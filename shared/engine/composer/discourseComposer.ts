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
  CAT_PHU_TINH_105_SET,
  SAT_BIEN_DONG_105_SET,
  buildPalaceAuxSynthesisSentence,
  describeAuxStarRealLife,
  describeHealthCulturalFacts,
  findPalaceByBranch,
  formatBrightnessVi,
  getTamHopIndices,
  getXungChieuIndex,
  type TopicAnnualInput,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';
import type { CungThongDieuHauResult } from '../rules/baziZbzqEvaluators.js';
import {
  evaluateToanThuQ1Patterns,
  selectToanThuPatternsForChapter,
  type ToanThuMatchedPattern,
} from '../rules/toanThuCachCucDetector.js';

export const DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI =
  'Lưu ý không mang tính y khoa: Vận Mệnh chủ động khóa toàn bộ suy diễn sức khỏe. Mục Tật Ách chỉ ghi nhận vị trí sao trên lá số và gợi ý nhịp sinh hoạt điều tiết theo khí hậu ngũ hành để tham khảo văn hóa, tuyệt đối không nhận định thể trạng cơ quan hay thay thế tư vấn chuyên môn y tế.';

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
    if (typeof value === 'number' && !Number.isFinite(value)) return 'null';
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new TypeError('canonicalJson: value cannot be serialized to JSON');
    }
    return serialized;
  }
  const withToJson = value as { toJSON?: unknown };
  if (typeof withToJson.toJSON === 'function') {
    const jsonVal = (withToJson as { toJSON: () => unknown }).toJSON();
    if (jsonVal === undefined) return 'null';
    return canonicalJson(jsonVal);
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

export function computePacketHash(packet: ReadingEvidencePacket | unknown): string {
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
  /\b(?:Wave\s+\d+|VM-[A-Z]{2,4}-[A-Z0-9._-]+|TB-II(?:\.\d+)*|TB-III(?:\.\d+)*|II\.11(?:\.\d+)*|III\.3\.2\.(?:16|17|18)|undefined|null)\b|\[\[\s*S\d+\s*\]\]|\(\?\)|(?:\bzh_[a-z0-9_-]+|\b[a-z0-9_-]+)\.md:\d+/gi;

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

// Strip ONLY duplicate raw star-pair tuple dumps like `(Kình Dương–Địa Kiếp, Hỏa Tinh–Địa Kiếp, Địa Kiếp)`
// CR #39: NEVER strip legitimate palace snapshots like `Thiên Di (Ngọ: Thái Dương – Miếu, Hóa Lộc)` (which have `:` or brightness labels)!
const RAW_PAIR_TUPLE_PAREN_RE =
  /\s*\((?!\s*[^():]*:)(?![^()]*(?:Miếu|Vượng|Đắc|Bình|Hãm|Vô Chính Diệu|tuổi\s+Âm|Lưu\s+Niên|Đại\s+Hạn|Bản\s+Mệnh))[^():—]*\p{L}[–-]\p{L}[^():—]*,\s*[^():—]+\)/gu;

/**
 * Strips internal corpus line-number annotations and dev markers (`L14877`,
 * `Wave 3`, `VM-CT-`, `TB-II.*`, `[[S1]]`, `sót chữ`, `đảo cực`, `tách x.y`, `(?)`)
 * from any string (safe for both provenance labels and consumer prose).
 */
export function stripInternalCorpusMarkers(raw: string): string {
  return raw
    .replace(/^\s*\[(?:Toàn Thư|Bắc Phái[^\]]*|Nam Phái[^\]]*)[^\]]*\]\s*/gi, '')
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

// ---------------------------------------------------------------------------
// 12-Palace Practical Domain Calibration, Branch/Conditional Resolution &
// Deterministic Parentheses Flattener (Gen-4 P0-2, P0-3, P1-5.2)
// ---------------------------------------------------------------------------

export const PALACE_PRACTICAL_DOMAIN_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'định vị bản thân, thói quen kỷ luật và hướng phát triển cốt lõi',
  'Phụ Mẫu': 'việc học hỏi từ bề trên, cố vấn, giấy tờ thủ tục và nề nếp gia đình',
  'Phúc Đức': 'đời sống tinh thần, nhịp nghỉ ngơi và nền tảng gia tộc',
  'Điền Trạch': 'chỗ ở, không gian sinh hoạt và tài sản tích lũy dài hạn',
  'Quan Lộc': 'công việc, định hướng chuyên môn và lộ trình sự nghiệp',
  'Nô Bộc': 'quan hệ cộng sự, đối tác và mạng lưới hợp tác',
  'Thiên Di': 'môi trường bên ngoài, giao tế đối ngoại và nhịp dịch chuyển',
  'Tật Ách': 'nhịp sinh hoạt hằng ngày, giấc ngủ và cân bằng sức bền',
  'Tài Bạch': 'dòng tiền, định giá năng lực và kỷ luật tích lũy',
  'Tử Tức': 'thế hệ sau, dự án ươm mầm mới và trách nhiệm chăm lo',
  'Phu Thê': 'tình cảm, giao tiếp hai chiều và tiêu chuẩn đồng hành',
  'Huynh Đệ': 'mối quan hệ anh em, đồng đội và sự phối hợp ngang hàng',
};

/**
 * Eliminates raw `"thuộc cung này"` / `"chủ đề cung này"` placeholders with
 * palace-specific Vietnamese phrasing across all 12 palaces, and enforces
 * age-tier calibration (e.g. `nominalAge <= 24` / `youth` NEVER recommends
 * commercial `"mở rộng thị trường"` — especially on `Phụ Mẫu`).
 */
export function calibratePalaceAndAgeCue(
  raw: string,
  palaceName?: string,
  lifeStageOrAge?: LifeStageId | number,
): string {
  if (!raw) return '';
  let out = raw;
  const isYouth =
    lifeStageOrAge === 'youth' ||
    (typeof lifeStageOrAge === 'number' && Number.isFinite(lifeStageOrAge) && lifeStageOrAge <= 24);
  const resolvedDomain =
    (palaceName && PALACE_PRACTICAL_DOMAIN_VI[palaceName]) ||
    'định hướng thực tế của cung đang xét';

  // Replace raw placeholder phrases cleanly
  out = out
    .replace(/trong\s+lĩnh\s+vực\s+thuộc\s+cung\s+này/gi, `trong mảng ${resolvedDomain}`)
    .replace(/trong\s+phạm\s+vi\s+chủ\s+đề\s+cung\s+này/gi, `trong mảng ${resolvedDomain}`)
    .replace(/chủ\s+đề\s+cung\s+này/gi, resolvedDomain)
    .replace(/thuộc\s+cung\s+này/gi, `gắn với ${resolvedDomain}`);

  // Enforce youth (<= 24 tuổi Âm) age-tier calibration
  if (isYouth) {
    if (palaceName === 'Phụ Mẫu') {
      out = out
        .replace(
          /nhịp\s+dịch\s+chuyển,\s*công\s+tác\s+xa,\s*mở\s+rộng\s+thị\s+trường\s+hoặc\s+thay\s+đổi\s+phương\s+án\s+làm\s+việc/gi,
          'cơ hội học hỏi từ thầy cô, cố vấn, rèn nề nếp giấy tờ và tích lũy kỹ năng nền',
        )
        .replace(/công\s+tác\s+xa,\s*mở\s+rộng\s+thị\s+trường/gi, 'mở rộng trải nghiệm học thuật và học hỏi từ người đi trước')
        .replace(/mở\s+rộng\s+thị\s+trường(\s+mới)?/gi, 'mở rộng trải nghiệm học tập và tích lũy năng lực nền');
    } else {
      out = out
        .replace(
          /nhịp\s+dịch\s+chuyển,\s*công\s+tác\s+xa,\s*mở\s+rộng\s+thị\s+trường\s+hoặc\s+thay\s+đổi\s+phương\s+án\s+làm\s+việc/gi,
          'nhịp trải nghiệm mới, học hỏi thực tế và điều chỉnh phương pháp rèn luyện',
        )
        .replace(/mở\s+rộng\s+thị\s+trường(\s+mới)?/gi, 'tích lũy năng lực thực tế và mở rộng trải nghiệm nghề nghiệp sớm');
    }
  }
  return out;
}

/**
 * Deterministic prose sanitizer pass that flattens ALL nested parentheses
 * `(... (...))` and adjacent `) (` / `)(` into clean em-dashes / semicolons
 * while guaranteeing balanced parentheses.
 */
export function flattenParentheses(raw: string): string {
  if (!raw || (!raw.includes('(') && !raw.includes(')'))) return raw;
  let out = raw;

  // Step 1: Iteratively flatten any nested inner `(...)` inside an outer `(...)`
  for (let pass = 0; pass < 6; pass++) {
    let depth = 0;
    let changed = false;
    let result = '';
    for (let i = 0; i < out.length; i++) {
      const ch = out[i]!;
      if (ch === '(') {
        depth++;
        if (depth >= 2) {
          // Find matching close for this inner paren
          let innerDepth = 1;
          let j = i + 1;
          while (j < out.length && innerDepth > 0) {
            if (out[j] === '(') innerDepth++;
            else if (out[j] === ')') innerDepth--;
            j++;
          }
          if (innerDepth === 0) {
            const inner = out.slice(i + 1, j - 1).trim();
            const trimmedResult = result.trimEnd();
            const needsDash = trimmedResult.length > 0 && !/[:;,–—-]$/.test(trimmedResult);
            if (inner.length > 0) {
              const sep = inner.length <= 28 && !/[,;]/.test(inner) ? ' – ' : ' — ';
              result = needsDash ? `${trimmedResult}${sep}${inner}` : `${trimmedResult} ${inner}`;
            } else {
              result = trimmedResult;
            }
            depth--;
            i = j - 1;
            changed = true;
            continue;
          }
        }
        result += ch;
      } else if (ch === ')') {
        depth = Math.max(0, depth - 1);
        result += ch;
      } else {
        result += ch;
      }
    }
    out = result;
    if (!changed) break;
  }

  // Step 2: Merge adjacent `) (` or `)(` cleanly without creating `(Branch; Palace)` tuples!
  out = out.replace(
    /\(\s*(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\s*\)\s*\(\s*([^()]+)\s*\)/g,
    (_m, br: string, rest: string, offset: number, full: string) => {
      const before = full.slice(Math.max(0, offset - 45), offset);
      const cleanRest = rest.trim();
      if (cleanRest && before.toLowerCase().includes(cleanRest.toLowerCase())) {
        return `(${br})`;
      }
      return `(${br}, gắn với ${cleanRest})`;
    },
  );
  out = out.replace(/\)\s*\(/g, '; ');

  // Step 3: Clean punctuation artifacts introduced around flattened parens
  out = out
    .replace(/\(\s*[;:,–—-]+\s*/g, '(')
    .replace(/\s*[;:,–—-]+\s*\)/g, ')')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return out;
}

const PALACE_NAME_PATTERN_VI =
  '(?:Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ)';
const BRANCH_NAME_PATTERN_VI =
  '(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)';
const DUP_PALACE_PAREN_RE = new RegExp(
  `(${PALACE_NAME_PATTERN_VI})\\s*\\(\\s*\\1\\s*\\)`,
  'gi',
);
const TAI_CUNG_TAI_CHI_RE = new RegExp(
  `tại\\s+cung\\s+(${PALACE_NAME_PATTERN_VI})\\s+tại\\s+(?:chi\\s+)?(${BRANCH_NAME_PATTERN_VI})(?![\\p{L}\\p{N}])`,
  'giu',
);
const CUNG_TAI_CHI_RE = new RegExp(
  `cung\\s+(${PALACE_NAME_PATTERN_VI})\\s+tại\\s+chi\\s+(${BRANCH_NAME_PATTERN_VI})(?![\\p{L}\\p{N}])`,
  'giu',
);
const BRANCH_SEMICOLON_TUPLE_RE = new RegExp(
  `\\(\\s*(${BRANCH_NAME_PATTERN_VI})\\s*;\\s*([^()]+)\\)`,
  'gu',
);

const TAI_STAR_TAI_CHI_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:tại|ở|nơi)\\s+(?!cung\\s+)([^.,;()\\n]{2,34}?)\\s+tại\\s+(${BRANCH_NAME_PATTERN_VI})(?![\\p{L}\\p{N}])`,
  'giu',
);
const TAI_PALACE_OCCURRENCE_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])tại\\s+(?:cung\\s+)?(${PALACE_NAME_PATTERN_VI})(?:\\s*\\(([^()]{1,24})\\))?(?![\\p{L}\\p{N}])`,
  'giu',
);

function deduplicateIntraSentenceTaiPalace(text: string): string {
  if (!/tại\s+/i.test(text)) return text;
  const sentences = text.split(/(?<=[.!?])\s+/);
  const fixed = sentences.map((sent) => {
    const firstSeenHasBranch = new Map<string, boolean>();
    return sent.replace(
      TAI_PALACE_OCCURRENCE_RE,
      (full, palace: string, branchParen?: string) => {
        const key = palace.toLowerCase();
        if (!firstSeenHasBranch.has(key)) {
          firstSeenHasBranch.set(key, Boolean(branchParen));
          return full;
        }
        const hadBranch = firstSeenHasBranch.get(key) ?? false;
        if (branchParen && !hadBranch) {
          firstSeenHasBranch.set(key, true);
          return `tại đây (${branchParen})`;
        }
        return 'tại đây';
      },
    );
  });
  return fixed.join(' ');
}

function deduplicateInlineTagList(text: string): string {
  // Collapse overlapping inline VCD + Thân cư <P> (Vô Chính Diệu) tag dumps (e.g. chart-1:L29):
  // "với Vô Chính Diệu tại Phúc Đức, Hóa Khoa, Thân cư Phúc Đức (Vô Chính Diệu)"
  // -> "với trục Thân cư Phúc Đức Vô Chính Diệu hội Hóa Khoa"
  let out = text.replace(
    new RegExp(
      `với\\s+Vô Chính Diệu\\s+tại\\s+(${PALACE_NAME_PATTERN_VI})\\s*,\\s*([^.;\\n]{2,80}?)\\s*,\\s*Thân cư\\s+\\1\\s*\\(\\s*Vô Chính Diệu\\s*\\)`,
      'gi',
    ),
    'với trục Thân cư $1 Vô Chính Diệu hội $2',
  );
  out = out.replace(
    new RegExp(
      `với\\s+Vô Chính Diệu\\s+tại\\s+(${PALACE_NAME_PATTERN_VI})\\s*,\\s*Thân cư\\s+\\1\\s*\\(\\s*Vô Chính Diệu\\s*\\)`,
      'gi',
    ),
    'với trục Thân cư $1 Vô Chính Diệu',
  );
  out = out.replace(
    new RegExp(
      `với\\s+Thân cư\\s+(${PALACE_NAME_PATTERN_VI})\\s*\\(\\s*Vô Chính Diệu\\s*\\)\\s*,\\s*([^.;\\n]{2,80}?)\\s*,\\s*Vô Chính Diệu\\s+tại\\s+\\1`,
      'gi',
    ),
    'với trục Thân cư $1 Vô Chính Diệu hội $2',
  );
  return out;
}

function stripBrightnessForBacPhai(label: string): string {
  return label
    .replace(/\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Lợi địa|Bất|Lợi)\s*,\s*/giu, '(')
    .replace(/,\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Lợi địa|Bất|Lợi)\s*\)/giu, ')')
    .replace(/\s*\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Lợi địa|Bất|Lợi)\s*\)/giu, '')
    .replace(/\s*[–-]\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Lợi địa|Bất|Lợi)(?![\p{L}\p{N}])/giu, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function localizeRawBrightnessInProse(text: string, silo?: ReadingSiloId): string {
  const isToanThu = silo === 'toan-thu';
  const loiReplacement = isToanThu ? 'Bình' : 'Lợi địa';
  let out = text
    .replace(/\(\s*Bất\s*\)/gu, '(Bất đắc địa)')
    .replace(/(?<![\p{L}\p{N}])Bất(\s*\/)/gu, 'Bất đắc địa$1')
    .replace(/([\/–-]\s*)Bất(?![\p{L}\p{N}])/gu, '$1Bất đắc địa')
    .replace(/\(\s*Lợi\s*\)/gu, `(${loiReplacement})`)
    .replace(/(?<![\p{L}\p{N}])Lợi(\s*\/)/gu, `${loiReplacement}$1`)
    .replace(/([\/–-]\s*)Lợi(?![\p{L}\p{N}])/gu, `$1${loiReplacement}`)
    .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*Miếu\s*\)/gi, '$1')
    .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*[–-]\s*Miếu(?![\p{L}\p{N}])/giu, '$1');
  if (isToanThu) {
    out = out
      .replace(/\(\s*Lợi địa\s*\)/gu, '(Bình)')
      .replace(/\(\s*Lợi địa\s*,/gu, '(Bình,')
      .replace(/,\s*Lợi địa\s*\)/gu, ', Bình)')
      .replace(/(?<![\p{L}\p{N}])Lợi địa(?![\p{L}\p{N}])/gu, 'Bình');
  }
  return out;
}

function deduplicateParenTagList(text: string): string {
  return text.replace(/\(([^()]{8,240})\)/g, (full, inner: string) => {
    if (!inner.includes(',')) return full;
    // Never touch compact palace snapshots with `:` like `(Ngọ: Thái Dương – Miếu, Hóa Lộc)`
    if (inner.includes(':')) return full;
    const rawParts = inner
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (rawParts.length < 2) return full;

    const deduped: string[] = [];
    const seenLower = new Set<string>();
    // Sort compound / more-informative tags first when checking subsumption
    for (const part of rawParts) {
      const lower = part.toLowerCase();
      if (seenLower.has(lower)) continue;
      // Drop standalone token if another part in the SAME parenthetical already embeds it as a compound
      // (e.g. "Thiên Mã" / "Lộc Tồn" subsumed by "Lộc Tồn – Thiên Mã", or "Vô Chính Diệu tại Phúc Đức"
      // subsumed by "Thân cư Phúc Đức – Vô Chính Diệu")
      const isSubsumed = rawParts.some((other) => {
        if (other === part) return false;
        const otherLower = other.toLowerCase();
        if (otherLower.length <= lower.length) return false;
        if (otherLower.includes(lower)) return true;
        if (
          lower.startsWith('vô chính diệu') &&
          otherLower.includes('vô chính diệu')
        ) {
          return true;
        }
        return false;
      });
      if (isSubsumed) continue;
      seenLower.add(lower);
      deduped.push(part);
    }
    if (deduped.length === 0) return '';
    return `(${deduped.join(', ')})`;
  });
}

function collapseDoubleColonsOutsideParens(text: string): string {
  if (!text.includes(':')) return text;
  const sentences = text.split(/(?<=[.!?])\s+/);
  const fixed = sentences.map((sent) => {
    let depth = 0;
    const colonPositions: number[] = [];
    for (let i = 0; i < sent.length; i++) {
      const ch = sent[i]!;
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ':' && depth === 0) colonPositions.push(i);
    }
    if (colonPositions.length < 2) return sent;
    // Keep the first colon (or convert 2nd+ colons to clean em-dash / comma clause break)
    let out = '';
    let last = 0;
    for (let k = 0; k < colonPositions.length; k++) {
      const pos = colonPositions[k]!;
      if (k === 0) {
        out += sent.slice(last, pos + 1);
      } else {
        const afterChar = sent[pos + 1] ?? '';
        const replacement = afterChar === ' ' ? ' —' : ' — ';
        out += sent.slice(last, pos) + replacement;
      }
      last = pos + 1;
    }
    out += sent.slice(last);
    return out;
  });
  return fixed.join(' ');
}

/**
 * Rock-solid consumer prose sanitizer applied across ALL user-facing text fields:
 * hero, leadParagraphVi, sections[].bodyVi/highlightsVi, practicalImplicationVi,
 * guidanceBulletsVi, culturalScopeNoteVi, baziBlock, abstentionVi, palaceDetailsByBranch, dateReading.
 */
export function sanitizeConsumerProse(raw: string): string {
  if (!raw) return '';
  // Preserve intentional paragraph breaks across downstream editorial polishing passes
  if (raw.includes('\n\n')) {
    return raw
      .split(/\n{2,}/)
      .map((para) => sanitizeConsumerProse(para))
      .filter(Boolean)
      .join('\n\n');
  }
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
  // 5. Fix doubled cultural scope prefix & known typos / raw internal topic names / garbled prepositions
  out = out
    .replace(
      /Phạm vi văn hóa\s*:\s*Phạm vi văn hóa(?:,\s*không mang tính y khoa)?\s*:?/gi,
      'Lưu ý không mang tính y khoa:',
    )
    .replace(/\bnhân mạnh\b/g, 'nhấn mạnh')
    .replace(/\bgiúp đóng vai trò\b/gi, 'đóng vai trò')
    .replace(
      /Thế sao gắn liền với đường nghề với công việc có tính di chuyển/gi,
      'Thế sao này hướng đường nghề về các công việc gắn với di chuyển, khảo sát hoặc kết nối liên vùng',
    )
    .replace(/với đường nghề với\s+/gi, 'hướng đường nghề về ')
    .replace(/trên chủ đề Theo năm này/gi, 'trong vận trình năm đang xét')
    .replace(/trên chủ đề Bản thân này/gi, 'ở nền tảng bản thân')
    .replace(/trên chủ đề Tài[–-]Điền này/gi, 'ở mạch tài chính và điền sản')
    .replace(/trên chủ đề Nghề nghiệp này/gi, 'trong đường sự nghiệp')
    .replace(/trên chủ đề Tình cảm này/gi, 'trong đời sống tình cảm')
    .replace(/trên chủ đề Tật Ách này/gi, 'về nhịp sinh hoạt và phục hồi')
    .replace(
      /(Giờ sinh[–-]cung Mệnh[^.\n]{0,80}?)\s*\(nghịch lý\)/gi,
      '$1 (trái cực theo tầng giờ sinh, tách biệt với trục Âm Dương Thuận Lý theo năm sinh)',
    )
    .replace(/nằm ở chỗ thế sao này lưu ý\s+/gi, 'đáng lưu tâm khi ');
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
  // 9. Eliminate forbidden filler phrases, retired Barnum phrasing & AI-analyst / corporate PMO buzzwords
  out = out
    .replace(/(?<![\p{L}\p{N}])nên làm(?![\p{L}\p{N}])/giu, (m) =>
      m[0] === 'N' ? 'Ưu tiên thực hành' : 'ưu tiên thực hành',
    )
    .replace(/(?<![\p{L}\p{N}])nên tránh(?![\p{L}\p{N}])/giu, (m) =>
      m[0] === 'N' ? 'Cần hạn chế' : 'cần hạn chế',
    )
    .replace(/kiểm soát biên độ rủi ro/gi, 'giữ giới hạn an toàn cho các cam kết')
    .replace(/tăng tốc đơn tuyến/gi, 'tăng tốc một chiều')
    .replace(/đầu mối bàn giao/gi, 'trách nhiệm trao nhận')
    .replace(/tiêu chí nghiệm thu/gi, 'chuẩn mực đối chiếu')
    .replace(/đo tiến độ bằng sản phẩm thực tế/gi, 'lấy thành quả thực tế làm thước đo')
    .replace(/khóa trần giải ngân/gi, 'giữ chừng mực khi xuất vốn')
    .replace(/tỷ lệ tiết kiệm theo quý/gi, 'nhịp tích lũy bền gốc đều đặn')
    .replace(/\bKPI\b/gi, 'thước đo thành quả')
    .replace(/\bchecklist\b/gi, 'danh mục rà soát')
    .replace(/\broadmap\b/gi, 'lộ trình dài hơi')
    .replace(/công việc theo dự án/gi, 'việc ngắn kỳ có hạn định')
    .replace(/kỷ luật quy trình/gi, 'phép tắc hành sự')
    .replace(/điều phối nhân sự/gi, 'sắp xếp người việc')
    .replace(/kiểm soát chất lượng/gi, 'thẩm định chuẩn mực')
    .replace(/dự án sáng tạo mới/gi, 'hướng lập nghiệp hay sáng tác mới')
    .replace(/mở ra nét\s+(dù |tuy |nếu |khi )/giu, 'gợi mở rằng $1')
    .replace(/mở ra nét\s+(?:thế sao|cấu trúc sao|bố cục sao)\s+/giu, 'gợi rõ ')
    // Purge robotic AI-analyst buzzwords into warm classical-modern Vietnamese
    .replace(/(?<![\p{L}\p{N}])Cấu trúc(?![\p{L}\p{N}])/gu, 'Bố cục')
    .replace(/(?<![\p{L}\p{N}])cấu trúc(?![\p{L}\p{N}])/gu, 'bố cục')
    .replace(/(?<![\p{L}\p{N}])Tín hiệu(?![\p{L}\p{N}])/gu, 'Dấu hiệu')
    .replace(/(?<![\p{L}\p{N}])tín hiệu(?![\p{L}\p{N}])/gu, 'dấu hiệu')
    .replace(/(?<![\p{L}\p{N}])Kiểm chứng(?![\p{L}\p{N}])/gu, 'Đối chiếu')
    .replace(/(?<![\p{L}\p{N}])kiểm chứng(?![\p{L}\p{N}])/gu, 'đối chiếu')
    .replace(/(?<![\p{L}\p{N}])Thanh khoản(?![\p{L}\p{N}])/gu, 'Tiền mặt xoay vòng')
    .replace(/(?<![\p{L}\p{N}])thanh khoản(?![\p{L}\p{N}])/gu, 'tiền mặt xoay vòng')
    .replace(/(?<![\p{L}\p{N}])Biên độ(?![\p{L}\p{N}])/gu, 'Mức dao động')
    .replace(/(?<![\p{L}\p{N}])biên độ(?![\p{L}\p{N}])/gu, 'mức dao động')
    .replace(/(?<![\p{L}\p{N}])Độ rộng(?=\s+(?:lên xuống|biến động|hao hụt|xoay vòng|an toàn|rủi ro|mở rộng))/gu, 'Mức dao động')
    .replace(/(?<![\p{L}\p{N}])độ rộng(?=\s+(?:lên xuống|biến động|hao hụt|xoay vòng|an toàn|rủi ro|mở rộng))/gu, 'mức dao động')
    .replace(/(?<![\p{L}\p{N}])Quỹ đệm(?![\p{L}\p{N}])/gu, 'Khoản dự phòng')
    .replace(/(?<![\p{L}\p{N}])quỹ đệm(?![\p{L}\p{N}])/gu, 'khoản dự phòng')
    .replace(/(?<![\p{L}\p{N}])Biên dự phòng(?![\p{L}\p{N}])/gu, 'Khoản dự phòng')
    .replace(/(?<![\p{L}\p{N}])biên dự phòng(?![\p{L}\p{N}])/gu, 'khoản dự phòng')
    .replace(/(?<![\p{L}\p{N}])Mốc đối chiếu(?![\p{L}\p{N}])/gu, 'Mốc rà soát')
    .replace(/(?<![\p{L}\p{N}])mốc đối chiếu(?![\p{L}\p{N}])/gu, 'mốc rà soát')
    .replace(/(?<![\p{L}\p{N}])Đầu ra tài chính(?![\p{L}\p{N}])/gu, 'Nguồn thu và thành quả tài chính')
    .replace(/(?<![\p{L}\p{N}])đầu ra tài chính(?![\p{L}\p{N}])/gu, 'nguồn thu và thành quả tài chính')
    .replace(/(?<![\p{L}\p{N}])Xung lực(?![\p{L}\p{N}])/gu, 'Khí thế bứt phá')
    .replace(/(?<![\p{L}\p{N}])xung lực(?![\p{L}\p{N}])/gu, 'khí thế bứt phá')
    .replace(/(?<![\p{L}\p{N}])Trọng lực(?![\p{L}\p{N}])/gu, 'Trọng tâm')
    .replace(/(?<![\p{L}\p{N}])trọng lực(?![\p{L}\p{N}])/gu, 'trọng tâm')
    .replace(/(?<![\p{L}\p{N}])đa phần việc(?![\p{L}\p{N}])/giu, 'nhiều phần việc')
    .replace(/(?<![\p{L}\p{N}])có\s+Vô\s+Chính\s+Diệu(?![\p{L}\p{N}])/gu, 'thuộc thế Vô Chính Diệu')
    .replace(/rút\s+từ\s+Tứ\s+Trụ\s+ba\s+trụ/giu, 'rút từ ba trụ Năm – Tháng – Ngày')
    .replace(
      /khả năng nắm bắt cơ hội tạo thu nhập nhanh nhưng đi kèm (?:biên độ|độ rộng|mức dao động) biến động lớn, dễ tăng giảm mạnh giữa các giai đoạn/giu,
      'biến động bất ngờ và lối đột phá phi truyền thống, đi kèm rủi ro hao hụt cao nếu thiếu kỷ luật giữ vốn gốc',
    )
    .replace(/(?<![\p{L}\p{N}])(?:đối với|với)\s+nam\s+mệnh,\s*/giu, '')
    .replace(/(?<![\p{L}\p{N}])của\s+nam\s+mệnh(?![\p{L}\p{N}])/giu, 'của bản mệnh')
    .replace(/\s*\(\s*nam\s+mệnh\s*\)/giu, '')
    .replace(/(?<![\p{L}\p{N}])Ngưỡng(?![\p{L}\p{N}])/gu, 'Mốc')
    .replace(/(?<![\p{L}\p{N}])ngưỡng(?![\p{L}\p{N}])/gu, 'mốc')
    .replace(/(?<![\p{L}\p{N}])Dữ kiện(?![\p{L}\p{N}])/gu, 'Thông tin')
    .replace(/(?<![\p{L}\p{N}])dữ kiện(?![\p{L}\p{N}])/gu, 'thông tin')
    .replace(/(?<![\p{L}\p{N}])Đầu việc(?![\p{L}\p{N}])/gu, 'Phần việc')
    .replace(/(?<![\p{L}\p{N}])đầu việc(?![\p{L}\p{N}])/gu, 'phần việc')
    .replace(/(?<![\p{L}\p{N}])Tách bạch(?![\p{L}\p{N}])/gu, 'Rạch ròi')
    .replace(/(?<![\p{L}\p{N}])tách bạch(?![\p{L}\p{N}])/gu, 'rạch ròi')
    .replace(/(?<![\p{L}\p{N}])Biến số(?![\p{L}\p{N}])/gu, 'Yếu tố đổi chiều')
    .replace(/(?<![\p{L}\p{N}])biến số(?![\p{L}\p{N}])/gu, 'yếu tố đổi chiều')
    .replace(/(?<![\p{L}\p{N}])Quy ước(?![\p{L}\p{N}])/gu, 'Thỏa thuận')
    .replace(/(?<![\p{L}\p{N}])quy ước(?![\p{L}\p{N}])/gu, 'thỏa thuận')
    .replace(/(?<![\p{L}\p{N}])Thực chứng(?![\p{L}\p{N}])/gu, 'Thực tế')
    .replace(/(?<![\p{L}\p{N}])thực chứng(?![\p{L}\p{N}])/gu, 'thực tế')
    .replace(/(?<![\p{L}\p{N}])Phân kỳ(?![\p{L}\p{N}])/gu, 'Chia chặng')
    .replace(/(?<![\p{L}\p{N}])phân kỳ(?![\p{L}\p{N}])/gu, 'chia chặng')
    .replace(/theo từng quý/giu, 'theo từng mùa vận')
    .replace(/(?<![\p{L}\p{N}])từng quý(?![\p{L}\p{N}])/giu, 'từng mùa vận')
    .replace(/(?<![\p{L}\p{N}])mỗi quý(?![\p{L}\p{N}])/giu, 'mỗi mùa vận')
    .replace(/\bphi\s+Liêm\s+Trinh\b/g, 'phi hóa Liêm Trinh')
    .replace(/(?<![\p{L}\p{N}])(?:Lưu\s+niên|lưu\s+niên)(?![\p{L}\p{N}])/gu, 'Lưu Niên')
    .replace(/(?<![\p{L}\p{N}])(?:Tiểu\s+hạn|tiểu\s+hạn)(?![\p{L}\p{N}])/gu, 'Tiểu Hạn')
    .replace(/(?<![\p{L}\p{N}])(?:Đại\s+hạn|đại\s+hạn)(?![\p{L}\p{N}])/gu, 'Đại Hạn')
    .replace(/(?<![\p{L}\p{N}])đại\s+vận(?![\p{L}\p{N}])/gu, 'Đại Vận')
    .replace(
      /((?:Tứ thế|Ngũ hành|Âm Dương)[^()\n]{0,36}cung\s+(Mệnh|Thân|Phúc Đức|Quan Lộc|Tài Bạch|Điền Trạch|Phu Thê|Thiên Di|Tật Ách|Phụ Mẫu|Huynh Đệ|Tử Tức|Nô Bộc))\s*\(\s*(?:cung\s+)?\2\s*\)/giu,
      '$1',
    )
    .replace(
      /(?<=\bnét\s+)(?!Tử Vi|Thiên |Thái |Vũ |Liêm |Tham |Cự |Thất |Phá |Văn |Tả |Hữu |Lộc |Kình |Đà |Hỏa |Linh |Địa |Đào |Hồng |Long |Phượng |Tam |Bát |Ân |Quốc |Đường |Thanh |Giải |Cô |Quả |Tang |Bạch |Đại |Tiểu |Kiếp |Phục |Lưu |Tuế |Hoa |Thai |Phong |Đẩu |Tuần |Triệt |Hóa )([A-ZĐÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ])/gu,
      (ch: string) => ch.toLocaleLowerCase('vi-VN'),
    );
  // 9b. Localize raw iztro brightness enums & normalize syntax (`tại cung X tại chi Y`, `tại <Star> tại <Chi>`, dup palace)
  out = localizeRawBrightnessInProse(out);
  out = out
    .replace(TAI_CUNG_TAI_CHI_RE, 'tại cung $1 ($2)')
    .replace(CUNG_TAI_CHI_RE, 'cung $1 ($2)')
    .replace(TAI_STAR_TAI_CHI_RE, 'nơi trục $1 ($2)')
    .replace(DUP_PALACE_PAREN_RE, '$1');
  // 9b2. Eliminate intra-sentence `tại <Palace> ... tại <Palace>` echoes cleanly
  out = deduplicateIntraSentenceTaiPalace(out);
  // 9c. Fix Hướng Tâm Tự Hóa wrong direction fallback ("phi hóa nhập đối cung X" -> "từ đối cung X phi Hóa nhập bản cung")
  out = out.replace(
    /Hướng Tâm Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ)\s*\(\s*phi hóa nhập đối cung\s+([^)]+)\)/giu,
    'Hướng Tâm Tự Hóa $1 (từ đối cung $2 phi Hóa $1 nhập bản cung)',
  );
  // 10. Flatten ALL nested & adjacent parentheses deterministically
  out = flattenParentheses(out);
  // 10b. Purge any residual `(<Branch>; <Rest>)` semicolon tuples & duplicate parenthetical/inline tags
  out = out.replace(
    BRANCH_SEMICOLON_TUPLE_RE,
    (_m, br: string, rest: string, offset: number, full: string) => {
      const before = full.slice(Math.max(0, offset - 45), offset);
      const cleanRest = rest.trim();
      if (cleanRest && before.toLowerCase().includes(cleanRest.toLowerCase())) {
        return `(${br})`;
      }
      return `tại ${br}, gắn với ${cleanRest}`;
    },
  );
  out = deduplicateParenTagList(out);
  out = deduplicateInlineTagList(out);
  // 10c. Smooth double "và ... và <action>" and repeated "Với ... với ..." prepositions
  out = out
    .replace(/\bvà\s+và\b/giu, 'và')
    .replace(
      /(\bvà\s+[^.,;:\n]{6,64}?)\s+và\s+(chủ động|duy trì|giữ|ưu tiên|tập trung|kiểm tra|xây dựng|tránh|nâng cao|phát huy|phân bổ|đối chiếu|cân đối)\b/giu,
      '$1, đồng thời $2',
    )
    .replace(/(?<![\p{L}\p{N}])Với\s+([^.,;:\n]{3,60}?)\s+với\s+/gu, 'Với $1 cùng ')
    .replace(/(?<![\p{L}\p{N}])với\s+([^.,;:\n]{3,45}?)\s+với\s+/gu, 'với $1 cùng ');
  // 10d. Eliminate `Ở chiều nâng đỡ, <Star> tại <Palace>:` splices and any double-colon sentences
  out = out.replace(
    /(Ở chiều nâng đỡ|Chiều nâng đỡ|Về chiều nâng đỡ),\s+([^.:\n]{3,60}?):\s*/gi,
    '$1, $2 gợi rõ ',
  );
  out = collapseDoubleColonsOutsideParens(out);
  // 11. Clean punctuation artifacts & empty parens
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
  // Break long multi-sentence prose blocks (> 100w) into crisp 45–85w readable paragraphs!
  if (countWordsVi(out) > 100) {
    return splitIntoReadableParagraphs(out, 85);
  }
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
const DANGLING_CAUSAL_START_RE = /^(?:[^:]{1,65}:\s*)?(?:vì|bởi vì|do|bởi)\s+/iu;
const CAUSAL_MAIN_CLAUSE_RE =
  /,\s*(?:nên|do đó|vì vậy|phần gợi ý|ưu tiên|cần|nên giữ|nên đặt|có thể|giúp|khiến|mạch này|trục này|người này|bản mệnh)/iu;
const BARE_DEFINITION_OR_COMPARISON_STUB_RE =
  /^(?:[^:]{1,75}:\s*)?(?:Quan hệ ngũ hành giữa|Khác với cách đọc ở|Khác với|Trái với|So với|Xét theo|Dựa trên|Trên cơ sở|Khi xét)\s+[^,.!?]+[.!?]?$/iu;
const DANGLING_LOCATIVE_STUB_RE =
  /(?:(?:việc|khi|rằng|chỗ)\s+tại\s+[^,.!?]{1,60}(?:\([^)]+\))?\s*[.!?]?$|(?:^|:\s*)tại\s+[^,.!?]{1,40}\([^)]+\)\s*[.!?]?$)/iu;

export function isBareLeadInStub(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed) return true;
  if (BARE_DEFINITION_OR_COMPARISON_STUB_RE.test(trimmed)) return true;
  if (DANGLING_CAUSAL_START_RE.test(trimmed) && !CAUSAL_MAIN_CLAUSE_RE.test(trimmed)) {
    return true;
  }
  return false;
}

const DANGLING_FRAMING_LEAD_RE =
  /^(?:[^:]{1,50}:\s*)?(?:Khi|Trước|Trong|Trên|Đặt vào|Dựa trên|Với|Từ|Bước vào|Bước sang|Ở\s+(?:tuổi|mốc|độ|chặng|giai đoạn|nhịp|vị trí)|Theo|Giữa|Dưới|Qua|Sau|Nhờ|Nhân)\b/iu;
const MAIN_CLAUSE_ACTION_START_RE =
  /^(?:tạm|tận dụng|dồn|lấy|dùng|lập|chủ động|ưu tiên|tập trung|giữ|rà soát|bám sát|điều chỉnh|cân chỉnh|phân|chốt|đặt|hạn chế|tránh|nên|cần|hãy|thì|sẽ|giúp|khiến|tạo|mở|tách|cân|chọn|gỡ|chia|coi|nuôi|soi|dành|đi theo|rèn|phát huy|bảo toàn|khóa|kiểm|thu gọn|mềm hóa|khai thác)\b/iu;

function splitTopLevelCommas(sentence: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < sentence.length; i++) {
    const ch = sentence[i]!;
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    else if (ch === ',' && depth === 0 && sentence[i + 1] === ' ') {
      const chunk = sentence.slice(start, i).trim();
      if (chunk) parts.push(chunk);
      start = i + 2;
      i++;
    }
  }
  const tail = sentence.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function isIncompleteClauseCut(candidate: string): boolean {
  if (!hasBalancedParens(candidate)) return true;
  if (DANGLING_LOCATIVE_STUB_RE.test(candidate)) return true;
  if (isBareLeadInStub(candidate)) return true;
  if (DANGLING_CONCESSIVE_RE.test(candidate) && !CONCESSIVE_RESOLUTION_RE.test(candidate)) {
    return true;
  }
  if (DANGLING_CONDITIONAL_RE.test(candidate) && !CONDITIONAL_RESOLUTION_RE.test(candidate)) {
    return true;
  }
  if (DANGLING_FRAMING_LEAD_RE.test(candidate) && splitTopLevelCommas(candidate).length <= 1) {
    return true;
  }
  return false;
}

const ENUM_OR_CONT_START_RE =
  /^(?:Triệt|Tuần|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Hóa Kỵ|Thiên Hình|hay\s|hoặc\s|và\s|cùng\s|nên\s|khiến\s|trong khi\s|nhưng\s|song\s|tuy nhiên\s|tiểu hạn\b|cố vấn\b|giấy tờ\b|thủ tục\b|nề nếp\b|định hướng\b|lộ trình\b|giao tế\b|không gian\b|nhịp nghỉ\b|thói quen\b|đồng đội\b|tiêu chuẩn\b|dự án\b|giấc ngủ\b|đối tác\b|tài sản\b)/iu;

function wouldSeverClauseMeaning(keptText: string, droppedTail: string): boolean {
  const k = keptText.trim();
  const d = droppedTail.trim();
  if (!d) return false;
  // Never chop mid-enumeration or drop the consequence/contrast clause
  if (ENUM_OR_CONT_START_RE.test(d)) return true;
  // Never chop off the main imperative/predicate clause after a framing lead (`Khi ...`, `Trước sức ép ...`, etc.)
  if (DANGLING_FRAMING_LEAD_RE.test(k) && splitTopLevelCommas(k).length <= 1) return true;
  if (MAIN_CLAUSE_ACTION_START_RE.test(d) && splitTopLevelCommas(k).length <= 1) return true;
  // Never leave a "Hai hệ ..." comparison mentioning only Tử Vi while dropping Bát Tự
  if (/Hai hệ|cả Tử Vi/i.test(k) && /Bát Tự/i.test(d) && !/Bát Tự/i.test(k)) return true;
  // Never drop the "tiểu hạn" half when the label announces "Đại hạn – Tiểu hạn"
  if (/Đại hạn\s*[–-]\s*Tiểu hạn/i.test(k) && /tiểu hạn/i.test(d)) return true;
  // Never end right after "không có X" / "sạch X" when the dropped tail carries the "nên ..." meaning
  if (/(?:không có|sạch)\s+[^,.!?]{2,35}$/i.test(k) && /\bnên\b|\bgiúp\b|\bdễ\b|\bthiên về\b/i.test(d)) {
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
    for (let idx = 0; idx < clauses.length; idx++) {
      const c = clauses[idx]!;
      const w = countWordsVi(c);
      if (kept.length > 0 && words + w > maxWords) {
        const preview = kept.join('; ');
        const dropped = clauses.slice(idx).join('; ');
        if (!isIncompleteClauseCut(ensureSentence(preview)) && !wouldSeverClauseMeaning(preview, dropped)) {
          break;
        }
      }
      kept.push(c);
      words += w;
    }
    if (kept.length < clauses.length) {
      const preview = kept.join('; ');
      const dropped = clauses.slice(kept.length).join('; ');
      const joinedClauses = ensureSentence(preview);
      if (
        countWordsVi(joinedClauses) <= maxWords &&
        !isIncompleteClauseCut(joinedClauses) &&
        !wouldSeverClauseMeaning(preview, dropped)
      ) {
        return joinedClauses;
      }
    }
  }
  const commaParts = splitTopLevelCommas(firstSentence);
  if (commaParts.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (let idx = 0; idx < commaParts.length; idx++) {
      const part = commaParts[idx]!;
      const w = countWordsVi(part);
      if (kept.length > 0 && words + w > maxWords && words >= 16) {
        const previewRaw = kept.join(', ');
        const droppedRaw = commaParts.slice(idx).join(', ');
        const preview = ensureSentence(previewRaw);
        if (!isIncompleteClauseCut(preview) && !wouldSeverClauseMeaning(previewRaw, droppedRaw)) {
          break;
        }
      }
      kept.push(part);
      words += w;
    }
    if (kept.length < commaParts.length) {
      const previewRaw = kept.join(', ');
      const droppedRaw = commaParts.slice(kept.length).join(', ');
      const candidate = ensureSentence(previewRaw);
      if (!isIncompleteClauseCut(candidate) && !wouldSeverClauseMeaning(previewRaw, droppedRaw)) {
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

function trimCorePreservingAnchors(
  sentences: readonly string[],
  maxWords: number,
): string {
  const cleanSents = sentences.map((s) => ensureSentence(s)).filter(Boolean);
  if (cleanSents.length === 0) return '';
  const anchorRe =
    /(?:Thái Vi Phú|Cốt Tủy Phú|Chư Tinh Vấn Đáp Luận|cách cục|lập cách|hội cách|hợp cách|thành cách|mang cách|Xét riêng cung Điền Trạch|nữ mệnh|Cung Thân|Thân cư|cung an Thân)/i;
  const chosen = new Set<number>([0]);
  for (let i = 1; i < cleanSents.length; i++) {
    if (anchorRe.test(cleanSents[i]!)) chosen.add(i);
  }
  let words = 0;
  for (const idx of chosen) words += countWordsVi(cleanSents[idx]!);
  for (let i = 1; i < cleanSents.length; i++) {
    if (chosen.has(i)) continue;
    const w = countWordsVi(cleanSents[i]!);
    if (words + w > maxWords) continue;
    chosen.add(i);
    words += w;
  }
  return [...chosen]
    .sort((a, b) => a - b)
    .map((idx) => cleanSents[idx]!)
    .join(' ');
}

function trimTimingPreservingAnchors(
  sentences: readonly string[],
  maxWords: number,
): string {
  const cleanSents = sentences.map((s) => ensureSentence(s)).filter(Boolean);
  if (cleanSents.length === 0) return '';
  const anchorRe =
    /(?:Lưu Động Tinh|Lưu Nguyệt|Xuân\s*\(Dần|Hạ\s*\(Tỵ|Thu\s*\(Thân|Đông\s*\(Hợi|Tứ Hóa\s+(?:Đại Hạn|Đại Vận|Lưu Niên)|Tam Hóa trùng phùng|Song Hóa điệp hội|Tam Trùng Kỵ|Khoa giải|Mạch Thể[–-]Dụng|Mạch Chuyển Kỵ)/i;
  const chosen = new Set<number>([0]);
  for (let i = 1; i < cleanSents.length; i++) {
    if (anchorRe.test(cleanSents[i]!)) chosen.add(i);
  }
  let words = 0;
  for (const idx of chosen) words += countWordsVi(cleanSents[idx]!);
  for (let i = 1; i < cleanSents.length; i++) {
    if (chosen.has(i)) continue;
    const w = countWordsVi(cleanSents[i]!);
    if (words + w > maxWords) continue;
    chosen.add(i);
    words += w;
  }
  return [...chosen]
    .sort((a, b) => a - b)
    .map((idx) => cleanSents[idx]!)
    .join(' ');
}

const PARAGRAPH_BREAK_STARTER_RE =
  /^(?:Ngay tại\s+|Lớp phụ tinh|Cát tinh|Áp lực phụ tinh|Điểm cộng|Tam phương tụ|Lưu Động Tinh|Tứ Hóa\s+(?:Đại Hạn|Đại Vận|Lưu Niên)|Lưu Nguyệt|Xét riêng cung Điền Trạch|Về nền nhà cửa|Xét theo nếp luận|Với nữ mệnh|Điểm hóa giải|Đáng chú ý|Điều kiện đổi chiều|Nếu\s+|Đặt trên nền Đại Vận Bát Tự|Trên phương diện|Song song đó|Thế Song Lộc|Thế Song Kỵ|Thế Kỵ xung|Mạch Thể[–-]Dụng|Mạch Chuyển Kỵ)/i;

function splitOversizedSentenceAtSemicolon(sent: string, maxWords = 105): readonly string[] {
  if (countWordsVi(sent) <= maxWords) return [sent];
  let depth = 0;
  const semiPositions: number[] = [];
  for (let i = 0; i < sent.length; i++) {
    const ch = sent[i]!;
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ';' && depth === 0) semiPositions.push(i);
  }
  if (semiPositions.length === 0) return [sent];
  const mid = Math.floor(sent.length / 2);
  let best = semiPositions[0]!;
  let bestDist = Math.abs(best - mid);
  for (const pos of semiPositions) {
    const d = Math.abs(pos - mid);
    if (d < bestDist) {
      best = pos;
      bestDist = d;
    }
  }
  const left = ensureSentence(sent.slice(0, best).trim());
  const rawRight = sent.slice(best + 1).trim();
  if (countWordsVi(left) < 20 || countWordsVi(rawRight) < 16) return [sent];
  const right = ensureSentence(rawRight.charAt(0).toUpperCase() + rawRight.slice(1));
  return [
    ...splitOversizedSentenceAtSemicolon(left, maxWords),
    ...splitOversizedSentenceAtSemicolon(right, maxWords),
  ];
}

export function splitIntoReadableParagraphs(text: string, targetMaxWords = 85): string {
  const trimmed = text.trim();
  if (!trimmed || trimmed.includes('\n\n')) return trimmed;
  if (countWordsVi(trimmed) <= 95) return trimmed;
  const rawSentences = trimmed.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const sentences = rawSentences.flatMap((s) => splitOversizedSentenceAtSemicolon(s, 102));
  if (sentences.length <= 1) return trimmed;

  const paragraphs: string[] = [];
  let current: string[] = [];
  let currentWords = 0;

  for (let i = 0; i < sentences.length; i++) {
    const sent = sentences[i]!;
    const sw = countWordsVi(sent);
    const preferBreakHere =
      current.length > 0 &&
      ((currentWords >= 36 && PARAGRAPH_BREAK_STARTER_RE.test(sent)) ||
        currentWords + sw > targetMaxWords);
    if (preferBreakHere) {
      paragraphs.push(current.join(' '));
      current = [sent];
      currentWords = sw;
    } else {
      current.push(sent);
      currentWords += sw;
    }
  }
  if (current.length > 0) {
    // Avoid a tiny orphan trailing paragraph if merging keeps the previous paragraph <= 100w
    if (paragraphs.length > 0 && currentWords < 20) {
      const prev = paragraphs[paragraphs.length - 1]!;
      if (countWordsVi(prev) + currentWords <= 100) {
        paragraphs[paragraphs.length - 1] = `${prev} ${current.join(' ')}`;
      } else {
        paragraphs.push(current.join(' '));
      }
    } else {
      paragraphs.push(current.join(' '));
    }
  }
  return paragraphs.join('\n\n');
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

const BAC_PHAI_AUX_STAR_SET: ReadonlySet<string> = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

const NO_MIEU_AUX_STAR_SET: ReadonlySet<string> = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Lộc Tồn',
]);

function localizeBrightnessVi(
  raw: string | null | undefined,
  silo?: ReadingSiloId,
): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed === 'Bất' || trimmed === 'Bất đắc' || trimmed === 'Bất đắc địa') return 'Bất đắc địa';
  if (trimmed === 'Lợi' || trimmed === 'Lợi địa') return silo === 'toan-thu' ? 'Bình' : 'Lợi địa';
  const mapped = formatBrightnessVi(trimmed);
  if (mapped === 'Bất') return 'Bất đắc địa';
  if (mapped === 'Lợi' || mapped === 'Lợi địa') return silo === 'toan-thu' ? 'Bình' : 'Lợi địa';
  return mapped;
}

function formatStarLabelLocalized(star: TopicStarInput, silo?: ReadingSiloId): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const rawBr = isBacPhai ? undefined : localizeBrightnessVi(star.brightness, silo);
  const br = rawBr && !(rawBr === 'Miếu' && NO_MIEU_AUX_STAR_SET.has(star.name)) ? rawBr : undefined;
  const parts = [br, star.sihuaTransform?.trim()].filter((x): x is string => Boolean(x));
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

const SIHUA_NAMES_SET: ReadonlySet<string> = new Set([
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
]);

const PURE_CAT_PHU_TINH_SET: ReadonlySet<string> = CAT_PHU_TINH_105_SET;

const PURE_SAT_BAI_PHU_TINH_SET: ReadonlySet<string> = SAT_BIEN_DONG_105_SET;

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
  silo?: ReadingSiloId,
): string[] {
  if (silo === 'bac-phai-phi-tinh' && kind === 'sat') return [];
  const allowedSet =
    silo === 'bac-phai-phi-tinh'
      ? BAC_PHAI_AUX_STAR_SET
      : kind === 'cat'
        ? PURE_CAT_PHU_TINH_SET
        : PURE_SAT_BAI_PHU_TINH_SET;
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
    const clean =
      silo === 'bac-phai-phi-tinh'
        ? stripBrightnessForBacPhai(raw.replace(/\s*\[[^\]]*\]/g, '').trim())
        : localizeRawBrightnessInProse(raw.replace(/\s*\[[^\]]*\]/g, '').trim());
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
 * For `bac-phai-phi-tinh`, strictly enforces 18-core-star isolation (Tả/Hữu/Xương/Khúc only).
 */
const PRIORITY_AUX_STAR_RANK: Readonly<Record<string, number>> = {
  'Lộc Tồn': 1, 'Thiên Khôi': 2, 'Thiên Việt': 3, 'Tả Phụ': 4, 'Tả Phù': 4, 'Hữu Bật': 5,
  'Văn Xương': 6, 'Văn Khúc': 7, 'Thiên Mã': 8, 'Hồng Loan': 9, 'Đào Hoa': 10, 'Đẩu Quân': 11,
  'Kình Dương': 12, 'Đà La': 13, 'Hỏa Tinh': 14, 'Linh Tinh': 15, 'Địa Không': 16, 'Địa Kiếp': 17,
  'Thiên Hình': 18, 'Cô Thần': 19, 'Quả Tú': 20, 'Phá Toái': 21, 'Tang Môn': 22, 'Bạch Hổ': 23,
  'Thiên Khốc': 24, 'Thiên Hư': 25, 'Đại Hao': 26, 'Tiểu Hao': 27, 'Thiên Riêu': 28, 'Thiên Diêu': 28,
  'Thiên Hỷ': 29, 'Thiên Hỉ': 29,
};

function extractResidentPhuTinh(
  palace: TopicPalaceInput,
  kind: 'cat' | 'sat',
  silo?: ReadingSiloId,
): string[] {
  if (silo === 'bac-phai-phi-tinh' && kind === 'sat') return [];
  const allowedSet =
    silo === 'bac-phai-phi-tinh'
      ? BAC_PHAI_AUX_STAR_SET
      : kind === 'cat'
        ? PURE_CAT_PHU_TINH_SET
        : PURE_SAT_BAI_PHU_TINH_SET;
  const collected: { label: string; rank: number; order: number }[] = [];
  const seen = new Set<string>();
  let order = 0;
  for (const s of palace.minorStars) {
    if (MAJOR_STAR_SET.has(s.name)) continue;
    if (!allowedSet.has(s.name)) continue;
    if (seen.has(s.name)) continue;
    seen.add(s.name);
    const rawBr = silo === 'bac-phai-phi-tinh' ? undefined : localizeBrightnessVi(s.brightness, silo);
    const br = rawBr && !(rawBr === 'Miếu' && NO_MIEU_AUX_STAR_SET.has(s.name)) ? rawBr : undefined;
    collected.push({
      label: br ? `${s.name} (${br})` : s.name,
      rank: PRIORITY_AUX_STAR_RANK[s.name] ?? 99,
      order: order++,
    });
  }
  collected.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.order - b.order));
  return collected.map((c) => c.label);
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
  readonly isFemale?: boolean | undefined;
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
  readonly chartThesisVi?: string | undefined;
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
  silo: ReadingSiloId = 'nam-phai',
): string {
  if (!than) return '';
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const ageTag = typeof nominalAge === 'number' ? `ở mốc ${nominalAge} tuổi Âm` : '';
  const thanStarsPlain = !than.voChinhDieu && than.majorStars.length > 0
    ? than.majorStars.map((s) => s.name).join(' – ')
    : than.borrowedMajorStars.length > 0
      ? isBacPhai
        ? `Vô Chính Diệu (đối cung xung chiếu ${than.borrowedMajorStars.map((s) => s.name).join(' – ')})`
        : `Vô Chính Diệu, mượn chiếu ${than.borrowedMajorStars.map((s) => s.name).join(' – ')}`
      : 'Vô Chính Diệu';

  if (than.palaceName === 'Mệnh') {
    if (isBacPhai) {
      if (lifeStage === 'mature' || lifeStage === 'consolidating') {
        return `Thân Mệnh đồng cung tại ${than.palaceName} (${than.branchVi}) giữ trục nhất quán suốt đời; ${ageTag || 'ở chặng trung–hậu vận'}, mọi biến động Phi Tứ Hóa đều quy chiếu thẳng về gốc Mệnh.`;
      }
      return `Thân Mệnh đồng cung tại ${than.palaceName} (${than.branchVi}) khiến tiên thiên và hậu vận đi chung một trục, lấy ${thanStarsPlain} làm điểm neo tiếp nhận Phi Hóa.`;
    }
    if (lifeStage === 'mature' || lifeStage === 'consolidating') {
      return `Thân cư Mệnh (${than.branchVi}, đồng cung) giữ khí chất nhất quán suốt đời; ${ageTag || 'ở trung–hậu vận'}, lập trường bám chắc trục gốc ban đầu.`;
    }
    return `Thân cư Mệnh (${than.branchVi}, đồng cung) khiến bản tính tiên thiên và lựa chọn hậu vận thống nhất một mạch từ sớm đến muộn.`;
  }

  const thanDomainHint: Readonly<Record<string, string>> = {
    'Phúc Đức': 'đời sống tinh thần và độ an định nội tâm',
    'Quan Lộc': 'địa vị nghề nghiệp và chuẩn mực chuyên môn',
    'Tài Bạch': 'năng lực tự chủ tài chính và tích lũy thực tế',
    'Phu Thê': 'đời sống hôn nhân và sự đồng hành gia đạo',
    'Thiên Di': 'môi trường xã hội và biên độ dịch chuyển bên ngoài',
  };
  const domainText = thanDomainHint[than.palaceName] ?? `mảng ${than.palaceName}`;

  if (isBacPhai) {
    if (lifeStage === 'youth') {
      return `Cung Thân an tại ${than.palaceName} (${than.branchVi}) mang ${thanStarsPlain}: ${ageTag || 'giai đoạn trước tuổi 30'}, Mệnh giữ trục tiên thiên trong khi Thân dẫn hướng hậu vận sang ${domainText}.`;
    }
    if (lifeStage === 'building') {
      return `Cung Thân an tại ${than.palaceName} (${than.branchVi}) mang ${thanStarsPlain}: qua tuổi 30 (${ageTag || 'đầu trung vận'}), trọng tâm hậu vận dịch chuyển sang trục ${domainText}.`;
    }
    if (lifeStage === 'consolidating') {
      return `Cung Thân an tại ${than.palaceName} (${than.branchVi}) mang ${thanStarsPlain}: ${ageTag || 'giữa trung vận'}, trục hậu vận điều phối trực tiếp qua ${domainText}.`;
    }
    return `Cung Thân đặt tại ${than.palaceName} (${than.branchVi}) mang ${thanStarsPlain}: ${ageTag || 'ở hậu vận'}, cung Thân nắm vai trò dẫn trục cho ${domainText}.`;
  }

  if (lifeStage === 'youth') {
    return `Thân cư ${than.palaceName} (${than.branchVi}) có ${thanStarsPlain}: ${ageTag || 'trước tuổi 30'}, Mệnh dẫn chính còn Thân định hướng hậu vận về ${domainText}.`;
  }
  if (lifeStage === 'building') {
    return `Thân cư ${than.palaceName} (${than.branchVi}) có ${thanStarsPlain}: qua tuổi 30 (${ageTag || 'trung vận đầu'}), trọng lực chuyển dần sang Thân theo trục ${domainText}.`;
  }
  if (lifeStage === 'consolidating') {
    return `Thân cư ${than.palaceName} (${than.branchVi}) có ${thanStarsPlain}: ${ageTag || 'ở trung vận'}, cung Thân điều phối chính trên trục ${domainText}.`;
  }
  return `Thân cư ${than.palaceName} (${than.branchVi}) có ${thanStarsPlain}: ${ageTag || 'ở hậu vận'}, cung Thân giữ vai trò chủ đạo trên trục ${domainText}.`;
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
  readonly silo?: ReadingSiloId | undefined;
}): SihuaCollisionInsight[] {
  const { banMenh, daiHan, luuNien, allPalaces, natalYearStemVi, daiHanStemVi, luuNienStemVi, targetYear, silo = 'nam-phai' } = params;
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const dhLayerLabel = isBacPhai ? 'Đại Vận' : 'Đại Hạn';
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
  // CodeRabbit #36/#38/#41:
  // - Require 3 ACTUALLY recorded Hóa Kỵ activations AND all known recorded branches to agree (<= 1 distinct known branch)
  //   before claiming `Tam Trùng Kỵ` (preventing undefined-branch transitivity mismatch across Natal vs Lưu Niên!).
  // - For `Song Trùng Kỵ`, select the actual recorded matching pair's placement & branches (never a non-matching 3rd entry!).
  if (daiHanStemVi && natalYearStemVi && daiHanStemVi === natalYearStemVi) {
    const alsoLuuNien = luuNienStemVi === daiHanStemVi;
    const sameKyTarget = (a: ReadingSihuaTransformInput, b: ReadingSihuaTransformInput): boolean =>
      a.starName === b.starName &&
      (a.branchIndex === undefined || b.branchIndex === undefined || a.branchIndex === b.branchIndex);

    const knownThreeKyBranches = new Set(
      [bmKy?.branchIndex, dhKy?.branchIndex, lnKy?.branchIndex].filter(
        (b): b is number => b !== undefined,
      ),
    );
    const hasThreeRecordedKy = Boolean(
      alsoLuuNien &&
        bmKy &&
        dhKy &&
        lnKy &&
        bmKy.starName === dhKy.starName &&
        dhKy.starName === lnKy.starName &&
        knownThreeKyBranches.size <= 1,
    );
    const matchingKyPair:
      | readonly [ReadingSihuaTransformInput, ReadingSihuaTransformInput]
      | undefined = !hasThreeRecordedKy
      ? bmKy && dhKy && sameKyTarget(bmKy, dhKy)
        ? [bmKy, dhKy]
        : alsoLuuNien && bmKy && lnKy && sameKyTarget(bmKy, lnKy)
          ? [bmKy, lnKy]
          : alsoLuuNien && dhKy && lnKy && sameKyTarget(dhKy, lnKy)
            ? [dhKy, lnKy]
            : undefined
      : undefined;
    const hasTwoRecordedKy = Boolean(matchingKyPair);

    const pickRecordedKyHost = (
      candidates: readonly (ReadingSihuaTransformInput | undefined)[],
    ): ReadingSihuaTransformInput | undefined =>
      candidates.find((c) => c && c.branchIndex !== undefined && Boolean(c.palaceName)) ??
      candidates.find((c) => c && c.branchIndex !== undefined) ??
      candidates.find((c): c is ReadingSihuaTransformInput => Boolean(c));

    const kyStar = hasThreeRecordedKy
      ? pickRecordedKyHost([dhKy, bmKy, lnKy])
      : matchingKyPair
        ? pickRecordedKyHost(matchingKyPair)
        : undefined;
    const affected = Array.from(
      new Set(
        (hasThreeRecordedKy
          ? [bmKy?.branchIndex, dhKy?.branchIndex, lnKy?.branchIndex]
          : matchingKyPair
            ? [matchingKyPair[0].branchIndex, matchingKyPair[1].branchIndex]
            : []
        ).filter((b): b is number => b !== undefined),
      ),
    );
    const kyNote =
      hasThreeRecordedKy && kyStar
        ? ` và hình thành thế Tam Trùng Kỵ trên ${formatSihuaHostLabel(kyStar.starName, 'Hóa Kỵ')} tại ${kyStar.palaceName ?? kyStar.branchVi ?? 'cung nhập hạn'}`
        : hasTwoRecordedKy && kyStar
          ? ` khiến ${formatSihuaHostLabel(kyStar.starName, 'Hóa Kỵ')} tại ${kyStar.palaceName ?? kyStar.branchVi ?? 'cung nhập hạn'} chịu thế Song Trùng Kỵ`
          : '';
    insights.push({
      kind: 'dong_can',
      labelVi: alsoLuuNien ? `Đồng can ${daiHanStemVi} cả 3 tầng` : `${dhLayerLabel} đồng can ${daiHanStemVi} với Bản Mệnh`,
      summaryVi: alsoLuuNien
        ? `Can ${dhLayerLabel} (${daiHanStemVi}) trùng khớp với cả can Bản Mệnh lẫn Lưu Niên ${targetYear ?? ''} (${luuNienStemVi}), gây cộng hưởng Tứ Hóa ba tầng${kyNote} đồng thời nhấn mạnh cả Lộc–Quyền–Khoa trên đúng các cung gốc.`
        : `Can ${dhLayerLabel} (${daiHanStemVi}) trùng với can Bản Mệnh (${natalYearStemVi}), gây cộng hưởng Tứ Hóa song trùng${kyNote}.`,
      affectedBranches: affected,
    });
  }

  // 2. Trùng Kỵ / Song Kỵ đồng cung (when not already fully explained by 3-layer same stem, OR distinct pair)
  const kyEntries = [
    bmKy ? { layer: 'Bản Mệnh', item: bmKy } : null,
    dhKy ? { layer: dhLayerLabel, item: dhKy } : null,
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
          summaryVi: isBacPhai
            ? `Mạch Phi Hóa dồn thế Song Kỵ khi ${formatSihuaHostLabel(a.item.starName, 'Hóa Kỵ')} (${a.layer}) hội cùng ${formatSihuaHostLabel(b.item.starName, 'Hóa Kỵ')} (${b.layer}) ngay tại ${palaceLabel}, tạo lực xung trực diện lên cung đối ứng.`
            : `Thế Song Kỵ hình thành khi ${formatSihuaHostLabel(a.item.starName, 'Hóa Kỵ')} (${a.layer}) hội cùng ${formatSihuaHostLabel(b.item.starName, 'Hóa Kỵ')} (${b.layer}) ngay tại ${palaceLabel}, đẩy độ nhạy và sức ép dồn nén tại trục này lên rõ rệt.`,
          affectedBranches: [a.item.branchIndex],
        });
      } else if (getXungChieuIndex(a.item.branchIndex) === b.item.branchIndex) {
        if (seenKyPairs.has(`opp-${pairKey}`)) continue;
        seenKyPairs.add(`opp-${pairKey}`);
        insights.push({
          kind: 'ky_xung',
          labelVi: `Kỵ xung đối cung (${a.item.palaceName ?? a.item.branchVi} ↔ ${b.item.palaceName ?? b.item.branchVi})`,
          summaryVi: isBacPhai
            ? `Mạch Kỵ xung đối cung hình thành giữa ${formatSihuaHostLabel(a.item.starName, 'Hóa Kỵ')} (${a.layer}, tại ${a.item.palaceName ?? a.item.branchVi}) và ${formatSihuaHostLabel(b.item.starName, 'Hóa Kỵ')} (${b.layer}, tại ${b.item.palaceName ?? b.item.branchVi}), đòi hỏi giữ kỷ luật giao kèo trước xung lực hai chiều.`
            : `Thế Kỵ xung xảy ra trên trục đối xứng giữa ${formatSihuaHostLabel(a.item.starName, 'Hóa Kỵ')} (${a.layer}, tại ${a.item.palaceName ?? a.item.branchVi}) và ${formatSihuaHostLabel(b.item.starName, 'Hóa Kỵ')} (${b.layer}, tại ${b.item.palaceName ?? b.item.branchVi}), nhắc giữ kỷ luật giao kèo và tránh phản ứng vội trước áp lực hai chiều.`,
          affectedBranches: [a.item.branchIndex, b.item.branchIndex],
        });
      }
    }
  }

  // 3. Song Lộc (two layers' Hóa Lộc meeting on same palace/axis, or Hóa Lộc meeting Lộc Tồn)
  const locEntries = [
    bmLoc ? { layer: 'Bản Mệnh', item: bmLoc } : null,
    dhLoc ? { layer: dhLayerLabel, item: dhLoc } : null,
    lnLoc ? { layer: `Lưu Niên ${targetYear ?? ''}`.trim(), item: lnLoc } : null,
  ].filter((x): x is { layer: string; item: ReadingSihuaTransformInput } => Boolean(x));

  const locTonPalace = isBacPhai ? undefined : allPalaces.find((p) => p.minorStars.some((s) => s.name === 'Lộc Tồn'));
  let foundSongLoc = false;

  // In Toàn Thư / Nam Phái, prioritize authentic classical Song Lộc (Lộc Tồn đồng cung / xung chiếu Hóa Lộc) FIRST!
  if (!isBacPhai && locTonPalace) {
    const matchingLoc = locEntries.find(
      (e) =>
        e.item.branchIndex !== undefined &&
        (e.item.branchIndex === locTonPalace.branchIndex ||
          getXungChieuIndex(e.item.branchIndex) === locTonPalace.branchIndex),
    );
    if (matchingLoc && matchingLoc.item.branchIndex !== undefined) {
      foundSongLoc = true;
      const isSame = matchingLoc.item.branchIndex === locTonPalace.branchIndex;
      const locAxis = new Set([
        locTonPalace.branchIndex,
        getXungChieuIndex(locTonPalace.branchIndex),
        ...getTamHopIndices(locTonPalace.branchIndex),
      ]);
      const kkOnAxis: string[] = [];
      for (const p of allPalaces) {
        if (!locAxis.has(p.branchIndex)) continue;
        for (const s of p.minorStars) {
          if ((s.name === 'Địa Không' || s.name === 'Địa Kiếp') && !kkOnAxis.includes(s.name)) {
            kkOnAxis.push(s.name);
          }
        }
      }
      const kkTail =
        kkOnAxis.length > 0
          ? `song có ${joinListVi(kkOnAxis)} chạm trục nên cần giữ kỷ luật tiền bạc để tránh hao hụt`
          : 'lại không vướng Địa Không hay Địa Kiếp trên trục nên lực tụ tài khá rõ';
      insights.push({
        kind: 'song_loc',
        labelVi: `Song Lộc giao trì (${matchingLoc.item.starName} Hóa Lộc ${matchingLoc.layer} – Lộc Tồn tại ${locTonPalace.palaceName})`,
        summaryVi: `${formatSihuaHostLabel(matchingLoc.item.starName, 'Hóa Lộc')} (${matchingLoc.layer}) ${isSame ? 'đồng cung' : 'xung chiếu'} Lộc Tồn tại ${locTonPalace.palaceName} (${locTonPalace.branchVi}), tạo thế Song Lộc tiếp sức cho nguồn lực, ${kkTail}.`,
        affectedBranches: [locTonPalace.branchIndex, matchingLoc.item.branchIndex],
      });
    }
  }

  for (let i = 0; i < locEntries.length && !foundSongLoc; i++) {
    for (let j = i + 1; j < locEntries.length && !foundSongLoc; j++) {
      const a = locEntries[i]!;
      const b = locEntries[j]!;
      if (a.item.branchIndex === undefined || b.item.branchIndex === undefined) continue;
      const opp = getXungChieuIndex(a.item.branchIndex);
      const [t1, t2] = getTamHopIndices(a.item.branchIndex);
      const isSameOrOpp = b.item.branchIndex === a.item.branchIndex || b.item.branchIndex === opp;
      const isTriad = b.item.branchIndex === t1 || b.item.branchIndex === t2;
      // Bắc Phái Phi Tinh NEVER claims Song Lộc across a Tam Hợp pair — ONLY đồng cung or opposite (1-7) axis!
      if (isSameOrOpp || (!isBacPhai && isTriad)) {
        if (insights.some((ins) => ins.kind === 'dong_can') && a.item.branchIndex === b.item.branchIndex) continue;
        foundSongLoc = true;
        const relation = b.item.branchIndex === a.item.branchIndex ? 'đồng cung' : b.item.branchIndex === opp ? 'xung chiếu' : 'tam hợp';
        const songLocLabel = `Song Lộc ${relation} (${a.item.starName} Hóa Lộc ${a.layer} – ${b.item.starName} Hóa Lộc ${b.layer})`;
        insights.push({
          kind: 'song_loc',
          labelVi: songLocLabel,
          summaryVi: isBacPhai
            ? `Thế Song Lộc trên trục Phi Hóa kích hoạt nhịp thuận khi ${formatSihuaHostLabel(a.item.starName, 'Hóa Lộc')} (${a.layer}) ${relation} cùng ${formatSihuaHostLabel(b.item.starName, 'Hóa Lộc')} (${b.layer}) qua trục ${a.item.palaceName ?? a.item.branchVi}.`
            : `Thế Song Lộc mở cửa thuận khi ${formatSihuaHostLabel(a.item.starName, 'Hóa Lộc')} (${a.layer}) ${relation} cùng ${formatSihuaHostLabel(b.item.starName, 'Hóa Lộc')} (${b.layer}) trên trục ${a.item.palaceName ?? a.item.branchVi}.`,
          affectedBranches: [a.item.branchIndex, b.item.branchIndex],
        });
      }
    }
  }

  // 4. Khoa giải Kỵ: {0, 6} in Bắc Phái Phi Tinh (NEVER Tam Hợp!); {0, 4, 6, 8} in Nam Phái & Toàn Thư
  const khoaEntries = [
    bmKhoa ? { layer: 'Bản Mệnh', item: bmKhoa } : null,
    dhKhoa ? { layer: dhLayerLabel, item: dhKhoa } : null,
    lnKhoa ? { layer: `Lưu Niên ${targetYear ?? ''}`.trim(), item: lnKhoa } : null,
  ].filter((x): x is { layer: string; item: ReadingSihuaTransformInput } => Boolean(x));

  const VALID_AXIS_OFFSETS = isBacPhai ? new Set([0, 6]) : new Set([0, 4, 6, 8]);
  let foundKhoaGiai = false;
  for (const ky of kyEntries) {
    if (foundKhoaGiai || ky.item.branchIndex === undefined) break;
    for (const khoa of khoaEntries) {
      if (khoa.item.branchIndex === undefined) continue;
      const offset = (((khoa.item.branchIndex - ky.item.branchIndex) % 12) + 12) % 12;
      if (!VALID_AXIS_OFFSETS.has(offset)) continue;
      foundKhoaGiai = true;
      const relVi = offset === 0 ? 'đồng cung' : offset === 6 ? 'đối cung xung chiếu' : 'hội chiếu tam hợp';
      insights.push({
        kind: 'khoa_giai',
        labelVi: `Khoa giải Kỵ (${khoa.item.starName} ${relVi} ${ky.item.starName})`,
        summaryVi: isBacPhai
          ? `Thế Khoa giải Kỵ mở lối hóa giải: ${formatSihuaHostLabel(khoa.item.starName, 'Hóa Khoa')} (${khoa.layer}, ${khoa.item.palaceName ?? khoa.item.branchVi}) ${relVi} ${formatSihuaHostLabel(ky.item.starName, 'Hóa Kỵ')} (${ky.layer}), giúp gỡ áp lực minh bạch.`
          : `Thế Khoa giải Kỵ đáng quý: ${formatSihuaHostLabel(khoa.item.starName, 'Hóa Khoa')} (${khoa.layer}, ${khoa.item.palaceName ?? khoa.item.branchVi}) ${relVi} ${formatSihuaHostLabel(ky.item.starName, 'Hóa Kỵ')} (${ky.layer}), giúp dịu sức ép bằng tri thức và uy tín.`,
        affectedBranches: [ky.item.branchIndex, khoa.item.branchIndex],
      });
      break;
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
  readonly silo?: ReadingSiloId | undefined;
}): ChartNarrativeSpineV2 {
  const { allPalaces, menhPalace, thanPalace, chartMeta, timing, annual, lunarYearStemVi, targetYear, silo = 'nam-phai' } = params;
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const nominalAge = timing?.nominalAge;
  const lifeStage = deriveLifeStage(nominalAge);
  const isPostThirty = typeof nominalAge === 'number' ? nominalAge >= 30 : lifeStage !== 'youth';
  const menhCluster = classifyStarCluster(menhPalace);
  const thanDomainChapterId = mapThanPalaceToChapterId(thanPalace?.palaceName);
  const menhThanArcVi = buildMenhThanArcText(menhPalace, thanPalace, lifeStage, nominalAge, silo);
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
    silo,
  });

  const chartThesisVi = (() => {
    if (!menhPalace) return undefined;
    const menhStars = !menhPalace.voChinhDieu && menhPalace.majorStars.length > 0
      ? menhPalace.majorStars.map((s) => s.name).join(' – ')
      : menhPalace.borrowedMajorStars.length > 0
        ? isBacPhai
          ? `Vô Chính Diệu (đối cung xung chiếu ${menhPalace.borrowedMajorStars.map((s) => s.name).join(' – ')})`
          : `Vô Chính Diệu mượn chiếu ${menhPalace.borrowedMajorStars.map((s) => s.name).join(' – ')}`
        : 'Vô Chính Diệu';
    const dhTerm = isBacPhai ? 'Đại Vận' : 'Đại Hạn';
    const dhNote = activeDaiHanPalace
      ? ` trong nhịp ${dhTerm} ${activeDaiHanPalace.palaceName} (${activeDaiHanPalace.branchVi})`
      : '';
    if (isBacPhai) {
      if (menhCluster === 'sat-pha-liem-tham') {
        return `Trên trục Thể–Dụng Bắc Phái, khí thế bứt phá của ${menhStars} tại ${menhPalace.branchVi} được rèn thành kỷ luật chủ động${dhNote}.`;
      }
      if (menhCluster === 'tu-phu-vu-tuong') {
        return `Theo phép Phi Tứ Hóa, cốt cách lá số đặt vào thế giữ chuẩn mực và quản trị của ${menhStars} tại ${menhPalace.branchVi}${dhNote}.`;
      }
      if (menhCluster === 'co-nguyet-dong-luong') {
        return `Trục Bắc Phái của lá số xoay quanh sự điều tiết giữa chiều sâu ${menhStars} tại ${menhPalace.branchVi} và dòng Phi Hóa${dhNote}.`;
      }
      if (menhCluster === 'cu-nhat') {
        return `Điểm neo Thể–Dụng nằm ở tính phân minh của ${menhStars} tại ${menhPalace.branchVi}, nơi minh bạch hóa tiêu chuẩn giúp tụ Lộc–Khoa${dhNote}.`;
      }
      return `Mạch Thể–Dụng của lá số xoay quanh khả năng tiếp nhận và chuyển hóa Phi Tứ Hóa trên nền ${menhStars} tại ${menhPalace.branchVi}${dhNote}.`;
    }
    if (menhCluster === 'sat-pha-liem-tham') {
      return `Sợi chỉ xuyên suốt lá số là bài toán rèn khí thế thực chiến của ${menhStars} tại ${menhPalace.branchVi} thành bản lĩnh có kỷ luật${dhNote}.`;
    }
    if (menhCluster === 'tu-phu-vu-tuong') {
      return `Mạch chủ đạo của lá số đặt vào thế giữ chuẩn mực và sức quản trị bền bỉ của ${menhStars} tại ${menhPalace.branchVi}${dhNote}.`;
    }
    if (menhCluster === 'co-nguyet-dong-luong') {
      return `Trục xuyên suốt của lá số xoay quanh sự điều hòa giữa chiều sâu nội tâm của ${menhStars} tại ${menhPalace.branchVi} với khả năng giữ lập trường thực tế${dhNote}.`;
    }
    if (menhCluster === 'cu-nhat') {
      return `Điểm nhấn xuyên suốt lá số nằm ở thế phân minh sáng – tối của ${menhStars} tại ${menhPalace.branchVi}, nơi minh bạch hóa tiêu chuẩn giúp chuyển áp lực thành uy tín${dhNote}.`;
    }
    return `Mạch xuyên suốt của lá số xoay quanh khả năng đọc đúng hoàn cảnh từ nền ${menhStars} tại ${menhPalace.branchVi}${dhNote}.`;
  })();

  return {
    ...(nominalAge !== undefined ? { nominalAge } : {}),
    ...(chartMeta?.yinYangLabelVi ? { isFemale: /Nữ/i.test(chartMeta.yinYangLabelVi) } : {}),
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
    ...(chartThesisVi ? { chartThesisVi } : {}),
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
    'theo-nam': 'vận trình đặt nặng phép tắc hành sự, giấy tờ và khả năng giữ bình tĩnh trước áp lực cạnh tranh',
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

const TRANG_SINH_CONTEXT_VI: Readonly<Record<string, readonly [string, string]>> = {
  'Tràng Sinh': ['nhịp khí khởi phát giàu sức sinh trưởng', 'mạch phát triển còn nhiều dư địa mở rộng'],
  'Mộc Dục': ['nhịp chuyển tiếp nhạy cảm trước đổi thay', 'giai đoạn dễ dao động cảm xúc khi làm mới phương án'],
  'Quan Đới': ['thế trưởng thành từng bước và dần định hình vị trí', 'nhịp tích lũy chuẩn mực để bước lên vai trò rõ nét hơn'],
  'Lâm Quan': ['lực thực thi dày dặn và độ chủ động cao', 'nền nội lực đủ sức gánh vác đầu việc trọng trách'],
  'Đế Vượng': ['đỉnh thế nội lực mạnh, cần giữ độ chừng mực', 'sức bật đạt độ sung mãn nhưng nên tiết chế để tránh quá tải'],
  'Suy': ['nhịp chững lại thiên về chiều sâu và bảo toàn', 'sắc thái thận trọng, ưu tiên giữ nền vững hơn mở rộng vội'],
  'Bệnh': ['nhịp nhắc giảm dàn trải và chú trọng phục hồi sức bền', 'tín hiệu tiết giảm áp lực thừa để giữ đều nhịp vận hành'],
  'Tử': ['sắc thái trầm lắng, lọc bỏ yếu tố nhiễu', 'nhịp thu về chiều sâu nội tại và tinh gọn ưu tiên'],
  'Mộ': ['khí chất thu liễm, tích trữ âm thầm và giữ nguồn lực chắc', 'xu hướng gom nền bền bỉ và ít phô trương ra ngoài'],
  'Tuyệt': ['điểm chuyển pha dứt khoát giữa chu kỳ cũ và lối đi mới', 'ngưỡng khép lại thói quen cũ để tái cấu trúc linh hoạt'],
  'Thai': ['mầm khởi tạo ý tưởng cho chặng tiếp nối', 'nhịp ươm nền chuẩn bị trước khi triển khai quy mô lớn'],
  'Dưỡng': ['nhịp nuôi dưỡng bền bỉ và tích lũy dài hơi', 'đà bồi đắp nền tảng từ tốn nhưng ổn định'],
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

const TRANG_SINH_DOMAIN_GLOSS_VI: Readonly<
  Record<string, Readonly<Record<CoreChapterDomain, string>>>
> = {
  'Bệnh': {
    'ban-than': 'nhịp nhắc tự tiết chế nội lực, tránh ôm đồm khiến tâm trí phân tán',
    nghe: 'nhịp nhắc thu gọn nhánh việc thừa để dồn công sức vào mũi nhọn sự nghiệp cốt lõi',
    'tai-dien': 'tín hiệu rà soát kỹ các khoản rò rỉ vốn và giữ chắc lớp tích lũy phòng vệ',
    'tinh-cam': 'nhịp nhắc giữ sự nhạy cảm tinh tế và san sẻ áp lực sớm để tránh dồn nén cảm xúc',
    'theo-nam': 'nhịp chùng có chủ đích, thích hợp tu chỉnh nền móng thay vì dốc sức dàn trải',
  },
  'Tuyệt': {
    'ban-than': 'ngưỡng chuyển pha dứt khoát giúp buông nếp cũ để mở lối tự chủ mới',
    nghe: 'điểm rẽ nghề nghiệp sắc nét, thuận cho việc cải tổ phương thức thay vì bám lối mòn',
    'tai-dien': 'ngưỡng phân tách rõ khoản đầu tư cũ – mới, nhắc giữ thanh khoản trước khi xoay trục vốn',
    'tinh-cam': 'điểm chuyển hóa cảm xúc sâu, đòi hỏi làm mới cách lắng nghe để giữ mạch gắn kết',
    'theo-nam': 'điểm gập của chu kỳ cũ nhằm khép lại vướng mắc và chuẩn bị bước sang chặng mới',
  },
  'Lâm Quan': {
    'ban-than': 'lực tự chủ sung mãn, dễ đứng mũi chịu sào khi có phương hướng minh bạch',
    nghe: 'nền nội lực dày dặn, đủ độ chín để gánh vác trọng trách chuyên môn hoặc điều phối',
    'tai-dien': 'đà tích tụ vững tay, thuận mở rộng nguồn thu gắn liền thực lực tự thân',
    'tinh-cam': 'tinh thần chủ động gánh vác và giữ nề nếp ổn định cho đời sống gia đạo',
    'theo-nam': 'thế chủ động hành sự, thuận triển khai kế hoạch đã chuẩn bị chín muồi',
  },
};

function describeTrangSinhNuance(
  palace: TopicPalaceInput,
  domainId: CoreChapterDomain,
): string {
  const ts = palace.trangSinhLabel;
  if (!ts || !TRANG_SINH_CONTEXT_VI[ts]) return '';
  const domainSpecific = TRANG_SINH_DOMAIN_GLOSS_VI[ts]?.[domainId];
  const pair = TRANG_SINH_CONTEXT_VI[ts]!;
  const domainOffset: Readonly<Record<CoreChapterDomain, number>> = {
    'ban-than': 0,
    nghe: 1,
    'tai-dien': 2,
    'tinh-cam': 3,
    'theo-nam': 4,
  };
  const idx = (palace.branchIndex + domainOffset[domainId] * 3) % 2;
  const tsGloss = domainSpecific ?? pair[idx]!;
  const starAnchor =
    !palace.voChinhDieu && palace.majorStars.length > 0
      ? palace.majorStars[0]!.name
      : palace.borrowedMajorStars[0]?.name;
  const starBridge = starAnchor ? ` đi cùng chất sao ${starAnchor}` : '';
  const tt = palace.thaiTueLabel && THAI_TUE_CONTEXT_VI[palace.thaiTueLabel]
    ? `, kết hợp ${palace.thaiTueLabel} (${THAI_TUE_CONTEXT_VI[palace.thaiTueLabel]})`
    : '';
  const frames = [
    `Khí vòng Tràng Sinh tại ${palace.palaceName} đóng ${ts}${starBridge}, gợi ${tsGloss}${tt}`,
    `Đặt vị thế ${ts} của vòng Tràng Sinh vào ${palace.palaceName}${starBridge} làm nổi bật ${tsGloss}${tt}`,
    `Nơi cung ${palace.palaceName} (${palace.branchVi}), khí ${ts}${starBridge} nghiêng về ${tsGloss}${tt}`,
  ];
  return frames[(palace.branchIndex + domainOffset[domainId]) % frames.length]!;
}

function describeBrightnessNuance(
  stars: readonly TopicStarInput[],
  lifeStage: LifeStageId,
  palaceName: string,
  domainId: CoreChapterDomain,
  branchIndex = 0,
  silo?: ReadingSiloId,
): string {
  const starWithLevel = stars
    .map((s) => ({ name: s.name, level: localizeBrightnessVi(s.brightness, silo) }))
    .filter((x): x is { readonly name: string; readonly level: string } => Boolean(x.level));
  if (starWithLevel.length === 0) return '';

  const mieuStars = starWithLevel.filter((x) => x.level === 'Miếu' || x.level === 'Vượng').map((x) => x.name);
  const dacStars = starWithLevel.filter((x) => x.level === 'Đắc' || x.level === 'Lợi địa').map((x) => x.name);
  const hamStars = starWithLevel.filter((x) => x.level === 'Hãm' || x.level === 'Bất đắc địa').map((x) => x.name);
  const binhStars = starWithLevel.filter((x) => x.level === 'Bình').map((x) => x.name);

  const hasMieuVuong = mieuStars.length > 0;
  const hasDac = dacStars.length > 0;
  const hasHam = hamStars.length > 0;
  const hasBinh = binhStars.length > 0;
  const allLead = starWithLevel.map((x) => x.name).slice(0, 2).join(' – ');
  const mieuLead = mieuStars.slice(0, 2).join(' – ');
  const dacLead = dacStars.slice(0, 2).join(' – ');
  const hamLead = hamStars.slice(0, 2).join(' – ');
  const binhLead = binhStars.slice(0, 2).join(' – ');

  const domainOffset: Readonly<Record<CoreChapterDomain, number>> = {
    'ban-than': 0,
    nghe: 1,
    'tai-dien': 2,
    'tinh-cam': 3,
    'theo-nam': 4,
  };
  const domainFocusVi: Readonly<Record<CoreChapterDomain, string>> = {
    'ban-than': 'bản lĩnh cốt lõi',
    nghe: 'đường công danh',
    'tai-dien': 'nền tài chính – tích sản',
    'tinh-cam': 'mạch gắn kết tình cảm',
    'theo-nam': 'nhịp vận hiện hành',
  };
  const focusPhrase = domainFocusVi[domainId];
  const variant = (branchIndex * 3 + domainOffset[domainId] + allLead.length) % 4;

  if (hasMieuVuong && !hasHam) {
    const mieuEntries = starWithLevel.filter((x) => x.level === 'Miếu' || x.level === 'Vượng');
    const mieuLevels = [...new Set(mieuEntries.map((x) => x.level))];
    if (mieuLevels.length === 1) {
      const exactMieu = mieuLevels[0]!;
      const mieuVariants = [
        `Đặt ở vị trí ${exactMieu}, ${mieuLead} tại ${palaceName} phát lộ rõ ${focusPhrase} mà ít bị hoàn cảnh làm nhiễu nhịp.`,
        `Nhờ thế sáng ${exactMieu}, ${mieuLead} giữ cho ${palaceName} sức bật thực chất và độ bền cho ${focusPhrase}.`,
        `Thế sáng ${exactMieu} của ${mieuLead} biến ${palaceName} thành điểm tựa chủ động nâng đỡ ${focusPhrase}.`,
        `${mieuLead} đứng đúng đất ${exactMieu} tại ${palaceName}, nhờ vậy lực triển khai đi thẳng vào ${focusPhrase} và dễ để lại dấu ấn rõ rệt.`,
      ];
      return mieuVariants[variant]!;
    }
    const mieuLabeled = mieuEntries
      .slice(0, 2)
      .map((x) => `${x.name} (${x.level})`)
      .join(' – ');
    const mixedBrightVariants = [
      `Đặt ở thế sáng ${mieuLabeled} tại ${palaceName}, bản cung phát lộ rõ ${focusPhrase} mà ít bị hoàn cảnh làm nhiễu nhịp.`,
      `Nhờ thế sáng ${mieuLabeled}, ${palaceName} giữ được sức bật thực chất và độ bền cho ${focusPhrase}.`,
      `Thế sáng của ${mieuLabeled} biến ${palaceName} thành điểm tựa chủ động nâng đỡ ${focusPhrase}.`,
      `${mieuLabeled} đứng thế sáng tại ${palaceName}, nhờ vậy lực triển khai đi thẳng vào ${focusPhrase} và dễ để lại dấu ấn rõ rệt.`,
    ];
    return mixedBrightVariants[variant]!;
  }
  if (hasMieuVuong && hasHam) {
    const brightPair = starWithLevel
      .filter((x) => x.level === 'Miếu' || x.level === 'Vượng')
      .slice(0, 2)
      .map((x) => `${x.name} ${x.level}`)
      .join(' – ');
    const dimPair = starWithLevel
      .filter((x) => x.level === 'Hãm' || x.level === 'Bất đắc địa')
      .slice(0, 2)
      .map((x) => `${x.name} ${x.level}`)
      .join(' – ');
    return `Cung ${palaceName} có thế sáng – tối đan xen trong bộ ${allLead} (${brightPair}, ${dimPair}), vừa tạo mũi nhọn cho ${focusPhrase} vừa đòi hỏi tự tiết chế ở góc dễ lệch nhịp.`;
  }
  if (hasDac && !hasHam) {
    const dacEntries = starWithLevel.filter((x) => x.level === 'Đắc' || x.level === 'Lợi địa');
    const dacLevels = [...new Set(dacEntries.map((x) => x.level))];
    const exactDac = dacLevels.length === 1 ? (dacLevels[0] === 'Đắc' ? 'Đắc địa' : dacLevels[0]!) : '';
    const dacSubject = exactDac
      ? dacLead
      : dacEntries
          .slice(0, 2)
          .map((x) => `${x.name} (${x.level === 'Đắc' ? 'Đắc địa' : x.level})`)
          .join(' – ');
    const dacTag = exactDac || 'vị thế thuận';
    const dacVariants = [
      `Ở vị trí ${dacTag}, ${dacSubject} tại ${palaceName} tạo nền đủ chắc để ${focusPhrase} trưởng thành qua kỷ luật thực tế.`,
      `${dacSubject} đứng mức ${dacTag} tại ${palaceName} — không phô trương nhưng bền lực khi đặt ${focusPhrase} vào môi trường rèn giũa đúng.`,
      `Vị thế ${dacTag} cho phép ${dacSubject} tại ${palaceName} vận hành ổn tay, giúp ${focusPhrase} giữ chuẩn mực trước áp lực bên ngoài.`,
      `${dacTag} giúp ${dacSubject} tại ${palaceName} duy trì sức bền ổn định cho ${focusPhrase}; càng bám nguyên tắc cốt lõi thì thực lực càng lộ rõ.`,
    ];
    return dacVariants[variant]!;
  }
  if (hasHam && !hasMieuVuong) {
    const hamEntries = starWithLevel.filter((x) => x.level === 'Hãm' || x.level === 'Bất đắc địa');
    const dimLevels = [...new Set(hamEntries.map((x) => x.level))];
    const dimLabel = dimLevels.length === 1 ? dimLevels[0]! : '';
    const hamSubject = dimLabel
      ? hamLead
      : hamEntries
          .slice(0, 2)
          .map((x) => `${x.name} (${x.level})`)
          .join(' – ');
    const dimTag = dimLabel || 'chưa đắc vị';
    if (lifeStage === 'mature' || lifeStage === 'consolidating') {
      return variant % 2 === 0
        ? `Với ${hamSubject} ở vị trí ${dimTag} tại ${palaceName}, độ chín trải nghiệm giúp thuần hóa bớt góc cạnh ban đầu và giữ ${focusPhrase} điềm tĩnh hơn.`
        : `Dù ${hamSubject} tọa ${dimTag} tại ${palaceName}, bề dày thực tế ở chặng hiện tại giúp hóa giải độ gắt và giữ vững chuẩn mực cho ${focusPhrase}.`;
    }
    const hamVariants = [
      `Vì ${hamSubject} tọa thế ${dimTag} tại ${palaceName}, ${focusPhrase} ở chặng đầu thường cần vài lần điều chỉnh phương pháp trước khi vào guồng vững.`,
      `${hamSubject} ở thế ${dimTag} tại ${palaceName} khiến thành quả trong ${focusPhrase} hiếm khi đến tức thì, nhưng lại rèn độ sắc khi biết mượn lực cát tinh tam phương.`,
      `Thế ${dimTag} của ${hamSubject} tại ${palaceName} nhắc tránh đốt cháy giai đoạn; đi từng nấc có kiểm chứng giúp chuyển bất lợi ban đầu của ${focusPhrase} thành kinh nghiệm thực chiến.`,
      `Đặt ${hamSubject} ở thế ${dimTag} tại ${palaceName}, sức mở của ${focusPhrase} phụ thuộc nhiều vào kỷ luật chọn môi trường và các trợ tinh hội chiếu từ bên ngoài.`,
    ];
    return hamVariants[variant]!;
  }
  if (hasBinh) {
    return `${binhLead} ở mức Bình hòa tại ${palaceName}, nên sắc thái của ${focusPhrase} nghiêng về thuận lợi hay áp lực tùy thuộc mạnh vào cát – sát tinh hội chiếu.`;
  }
  return '';
}

/**
 * Dedicated Vô Chính Diệu (VCD) classical analysis:
 * (a) Tuần/Triệt/Tam Không shielding vs unshielded VCD,
 * (b) Đối cung borrowed Chính tinh + brightness (strictly chiếu/mượn chiếu, NEVER cư trực tiếp!),
 * (c) Tam Hợp anchor density — CodeRabbit #40: inspects EACH trine individually so a VCD trine is NEVER called Hãm!
 */
function describeVcdStructure(
  palace: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[],
  domainId: CoreChapterDomain,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const hasTamKhong =
    !isBacPhai &&
    (palace.tuanTrung ||
      palace.trietLo ||
      (palace.tamKhongTypes && palace.tamKhongTypes.length > 0) ||
      palace.minorStars.some((s) => s.name === 'Địa Không' || s.name === 'Thiên Không'));

  const shieldMarks = isBacPhai
    ? []
    : [
        palace.tuanTrung ? 'Tuần Trung' : '',
        palace.trietLo ? 'Triệt Lộ' : '',
        palace.minorStars.some((s) => s.name === 'Địa Không') ? 'Địa Không' : '',
        palace.minorStars.some((s) => s.name === 'Thiên Không') ? 'Thiên Không' : '',
      ].filter(Boolean);

  const shieldClause = isBacPhai
    ? 'theo Bắc Phái Phi Tinh, cung không có chính tinh nên lấy đối cung cùng Tứ Hóa phi cung làm trục dẫn khí'
    : hasTamKhong
      ? `có ${joinListVi(shieldMarks.length > 0 ? shieldMarks : ['Tam Không'])} che chắn nên thế Vô Chính Diệu bớt chao đảo trước ngoại cảnh`
      : 'không có Tuần–Triệt hay Không tinh che chắn nên khá nhạy với hoàn cảnh và lực chiếu ngoài';

  let oppClause = '';
  if (palace.borrowedMajorStars.length > 0) {
    const firstB = palace.borrowedMajorStars[0]!;
    const trait = MAJOR_STAR_DOMAIN_TRAITS[firstB.name]?.[domainId];
    if (isBacPhai) {
      const oppPalace =
        allPalaces.length >= 12 ? findPalaceByBranch(allPalaces, getXungChieuIndex(palace.branchIndex)) : undefined;
      const oppNameTag = oppPalace ? `từ đối cung ${oppPalace.palaceName} (${oppPalace.branchVi})` : 'từ đối cung';
      oppClause = `Bộ sao đối cung xung chiếu ${palace.borrowedMajorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')} ${oppNameTag}${trait ? `, gợi ${trait}` : ''}; theo phép Bắc Phái Phi Tinh, cung Vô Chính Diệu luận trọng tâm qua đối cung xung chiếu, trục Phi Tứ Hóa và thế Thể–Dụng từ Lai Nhân Cung (không tính sao đối cung như chính tinh cư trực tiếp).`;
    } else {
      const borrowedStarsWithBr = palace.borrowedMajorStars.map((s) => ({
        name: s.name,
        level: localizeBrightnessVi(s.brightness, silo),
      }));
      const brightBorrowed = borrowedStarsWithBr.filter((x) => x.level === 'Miếu' || x.level === 'Vượng');
      const dimBorrowed = borrowedStarsWithBr.filter((x) => x.level === 'Hãm' || x.level === 'Bất đắc địa');
      const midBorrowed = borrowedStarsWithBr.filter((x) => x.level === 'Đắc' || x.level === 'Lợi địa' || x.level === 'Bình');
      let brHint = 'đóng vai trò tham chiếu bổ trợ';
      if (brightBorrowed.length > 0 && dimBorrowed.length > 0) {
        brHint = 'có thế sáng – tối đan xen nên vừa có lực dẫn hướng vừa cần tiết chế góc lệch nhịp';
      } else if (brightBorrowed.length > 0) {
        const uniqueBr = [...new Set(brightBorrowed.map((x) => x.level!))];
        const levelText =
          uniqueBr.length === 1
            ? uniqueBr[0]!
            : brightBorrowed.map((x) => `${x.name} ${x.level}`).join(' – ');
        brHint = `ở thế sáng ${levelText} nên tạo lực kéo định hướng khá rõ`;
      } else if (dimBorrowed.length > 0) {
        const uniqueDim = [...new Set(dimBorrowed.map((x) => x.level!))];
        const dimText =
          uniqueDim.length === 1
            ? uniqueDim[0]!
            : dimBorrowed.map((x) => `${x.name} ${x.level}`).join(' – ');
        brHint = `ở thế ${dimText} nên lực chiếu gián tiếp dễ mang theo độ chông chênh nếu thiếu kỷ luật giữ trục`;
      } else if (midBorrowed.length > 0) {
        const uniqueMid = [...new Set(midBorrowed.map((x) => x.level!))];
        const midText =
          uniqueMid.length === 1
            ? uniqueMid[0] === 'Đắc'
              ? 'Đắc địa'
              : uniqueMid[0] === 'Bình'
                ? 'Bình hòa'
                : uniqueMid[0]!
            : midBorrowed.map((x) => `${x.name} ${x.level}`).join(' – ');
        brHint = `ở mức ${midText} nên đóng vai trò tham chiếu bổ trợ`;
      }
      oppClause = `Đối cung đưa bộ sao mượn chiếu ${palace.borrowedMajorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')} — ${brHint}${trait ? `, gợi ${trait}` : ''}.`;
    }
  }

  let triadClause = '';
  if (!isBacPhai && allPalaces.length >= 12) {
    const [t1Idx, t2Idx] = getTamHopIndices(palace.branchIndex);
    const t1 = findPalaceByBranch(allPalaces, t1Idx);
    const t2 = findPalaceByBranch(allPalaces, t2Idx);

    const hasResidentMajor = (p: TopicPalaceInput | undefined): boolean =>
      Boolean(p && !p.voChinhDieu && p.majorStars.length > 0);
    const isAllHam = (p: TopicPalaceInput | undefined): boolean =>
      Boolean(p && !p.voChinhDieu && p.majorStars.length > 0) &&
      p!.majorStars.every((s) => formatBrightnessVi(s.brightness) === 'Hãm');
    const isBrightWing = (p: TopicPalaceInput | undefined): boolean =>
      Boolean(p && !p.voChinhDieu && p.majorStars.length > 0) &&
      p!.majorStars.some((s) => {
        const b = formatBrightnessVi(s.brightness);
        return b === 'Miếu' || b === 'Vượng' || b === 'Đắc';
      }) &&
      p!.majorStars.every((s) => formatBrightnessVi(s.brightness) !== 'Hãm');

    const t1Major = hasResidentMajor(t1);
    const t2Major = hasResidentMajor(t2);
    const t1Ham = isAllHam(t1);
    const t2Ham = isAllHam(t2);
    const t1Bright = isBrightWing(t1);
    const t2Bright = isBrightWing(t2);

    if (t1Ham && t2Ham && t1 && t2) {
      triadClause = `Hai cánh Tam Hợp (${t1.palaceName} – ${t2.palaceName}) đều rơi vào thế Toàn Hãm nên điểm tựa nền khá mỏng, càng đòi hỏi chọn môi trường kỷ luật và tránh quyết định mạo hiểm đơn độc.`;
    } else if (t1Ham && !t2Major && t1 && t2) {
      triadClause = `Cánh Tam Hợp ${t1.palaceName} mang chính tinh ở thế Hãm trong khi cánh ${t2.palaceName} cũng là cung Vô Chính Diệu, nên lực nâng nền còn mỏng và cần môi trường chuẩn mực để giữ trục.`;
    } else if (t2Ham && !t1Major && t1 && t2) {
      triadClause = `Cánh Tam Hợp ${t2.palaceName} mang chính tinh ở thế Hãm trong khi cánh ${t1.palaceName} cũng là cung Vô Chính Diệu, nên lực nâng nền còn mỏng và cần môi trường chuẩn mực để giữ trục.`;
    } else if (t1Bright && t2Bright && t1 && t2) {
      triadClause = `Hai cánh Tam Hợp quy tụ chính tinh sáng (${t1.palaceName} – ${t2.palaceName}), tạo khung nâng đỡ thực chất cho cung Vô Chính Diệu.`;
    } else if ((t1Bright && !t2Major && t1 && t2) || (t2Bright && !t1Major && t1 && t2)) {
      const brightWing = t1Bright ? t1 : t2;
      const vcdWing = t1Bright ? t2 : t1;
      triadClause = `Cánh Tam Hợp ${brightWing.palaceName} quy tụ chính tinh sáng tạo điểm tựa rõ rệt dù cánh ${vcdWing.palaceName} cũng thuộc thế Vô Chính Diệu.`;
    } else if (t1Major || t2Major) {
      const allStars = [t1, t2]
        .filter((p): p is TopicPalaceInput => Boolean(p && !p.voChinhDieu && p.majorStars.length > 0))
        .flatMap((p) => p.majorStars);
      const anyHam = allStars.some((s) => formatBrightnessVi(s.brightness) === 'Hãm');
      const anyBright = allStars.some((s) => {
        const b = formatBrightnessVi(s.brightness);
        return b === 'Miếu' || b === 'Vượng' || b === 'Đắc';
      });
      if (anyHam && anyBright) {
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
  const kyStar = [...palace.majorStars, ...palace.minorStars].find(
    (s) => s.sihuaTransform === 'Hóa Kỵ' || s.name === 'Hóa Kỵ',
  );
  const hasKy = Boolean(kyStar);
  const kyLabel = kyStar
    ? kyStar.name === 'Hóa Kỵ'
      ? 'Hóa Kỵ'
      : formatSihuaHostLabel(kyStar.name, 'Hóa Kỵ')
    : '';
  const residentLucSat = palace.minorStars.filter((s) => HEAVY_SAT_CHECK_SET.has(s.name));
  const hasLucSat = residentLucSat.length > 0;
  const hasThienMa = palace.minorStars.some((s) => s.name === 'Thiên Mã');
  const hasHeavyFriction = hasHam || hasKy || hasLucSat;

  const frictionTag = joinListVi(
    [
      hasHam ? 'sao Hãm' : '',
      hasLucSat ? 'sát tinh' : '',
      hasKy ? kyLabel : '',
    ].filter(Boolean),
  );

  const ageLabel =
    typeof nominalAge === 'number'
      ? `${nominalAge} tuổi Âm`
      : isPostThirty
        ? 'ngưỡng sau tuổi 30'
        : 'tiền vận';

  if (palace.tuanTrung && palace.trietLo) {
    if (isVcd) {
      return `Cả Tuần Trung lẫn Triệt Lộ cùng đóng tại ${palace.palaceName} tạo lớp chắn kép cho thế Vô Chính Diệu, lọc mạnh nhiễu bên ngoài nhưng làm nhịp mở đầu đi chậm.`;
    }
    return hasHeavyFriction
      ? `Tuần Trung và Triệt Lộ đồng cung tại ${palace.palaceName} ghìm chặt độ sắc của ${frictionTag}; lực cắt của Triệt dịu dần sau tuổi 30 trong khi Tuần tiếp tục bao bọc để cục diện chín muồi hơn.`
      : `Tuần Trung cùng Triệt Lộ án ngữ tại ${palace.palaceName} tạo độ ghìm kép lên chính tinh sáng; ${isPostThirty ? `khi đã qua tiền vận, ở mốc ${ageLabel}, lực cản của Triệt nới dần nhưng Tuần vẫn đòi hỏi sự bền bỉ đường dài` : 'nửa đầu chu kỳ dễ gặp độ trễ hoặc phải đổi lối trước khi bứt tốc'}.`;
  }

  if (palace.trietLo) {
    if (isVcd) {
      return isPostThirty
        ? `Triệt Lộ đóng tại cung Vô Chính Diệu ${palace.palaceName} từng tạo lớp lọc mạnh thời trẻ; bước sang mốc ${ageLabel}, độ cắt gắt đã dịu đi nhiều, giữ lại sự tỉnh táo hơn là cản trở.`
        : `Triệt Lộ án ngữ tại cung Vô Chính Diệu ${palace.palaceName} vừa đóng vai trò lá chắn giảm chao đảo, vừa tạo bước rẽ rõ ở giai đoạn trước 30 tuổi.`;
    }
    if (hasHeavyFriction) {
      return isPostThirty
        ? `Triệt Lộ tại ${palace.palaceName} làm dịu độ gắt của ${frictionTag} từ sớm; ${lifeStage === 'mature' ? `ở mốc ${typeof nominalAge === 'number' ? `${nominalAge} tuổi Âm` : 'hậu vận'}, lực cắt của Triệt đã nới lỏng, để lại sự chững chạc đã qua thử thách` : 'càng qua ngưỡng 30, thế cung càng chuyển từ gò bó sang thực tế, vững tay hơn'}.`
        : `Triệt Lộ tại ${palace.palaceName} cắt bớt phần sắc nhọn của ${frictionTag} ngay từ tiền vận, giúp tránh va chạm cực đoan khi chịu đi qua giai đoạn rèn nền ban đầu.`;
    }
    const maNote = hasThienMa ? ' — nhất là khi có Thiên Mã dễ rơi vào thế Mã lạc Không Vong, làm giảm độ bốc tức thời —' : '';
    return isPostThirty
      ? `Triệt Lộ tại ${palace.palaceName}${maNote} vốn gây lực cắt rõ nhất ở giai đoạn trước 30 tuổi; đến mốc ${ageLabel}, độ cản này đã nới dần, cho phép nền chính tinh sáng phát huy thực chất hơn.`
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

function describePalaceFactualHeader(
  palace: TopicPalaceInput,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const marks = isBacPhai
    ? []
    : [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `, có ${marks.join(' và ')} án ngữ` : '';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const majors = palace.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ');
    return `cung ${palace.palaceName} (${palace.branchVi}) có ${majors} tọa thủ${markSuffix}`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ');
    return isBacPhai
      ? `cung ${palace.palaceName} (${palace.branchVi}) Vô Chính Diệu, đối cung xung chiếu gồm ${borrowed}`
      : `cung ${palace.palaceName} (${palace.branchVi}) thuộc thế Vô Chính Diệu${markSuffix}, mượn chiếu từ cung đối diện gồm ${borrowed} (không tính như chính tinh cư trực tiếp)`;
  }
  return `cung ${palace.palaceName} (${palace.branchVi}) thuộc thế Vô Chính Diệu${markSuffix}`;
}

function describeSnapshotBrief(
  snap: ReadingPalaceSnapshot,
  includeCung = true,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const prefix = includeCung ? `cung ${snap.palaceName}` : snap.palaceName;
  const marks = isBacPhai
    ? []
    : [snap.tuanTrung ? 'Tuần Trung' : '', snap.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `, có ${marks.join(' & ')}` : '';
  const direct = snap.directMajorStarsVi.map((s) =>
    isBacPhai ? stripBrightnessForBacPhai(s) : localizeRawBrightnessInProse(s, silo),
  );
  const borrowed = snap.borrowedMajorStarsVi.map((s) =>
    isBacPhai ? stripBrightnessForBacPhai(s) : localizeRawBrightnessInProse(s, silo),
  );
  if (!snap.voChinhDieu && direct.length > 0) {
    return `${prefix} (${snap.branchVi}) có ${direct.join(' – ')}${markSuffix}`;
  }
  if (borrowed.length > 0) {
    return isBacPhai
      ? `${prefix} (${snap.branchVi}) Vô Chính Diệu, đối cung xung chiếu ${borrowed.join(' – ')}`
      : `${prefix} (${snap.branchVi}) Vô Chính Diệu, mượn chiếu ${borrowed.join(' – ')}${markSuffix}`;
  }
  return `${prefix} (${snap.branchVi}) Vô Chính Diệu${markSuffix}`;
}

function snapshotFromPalace(
  palace: TopicPalaceInput,
  ageMeta?: ReadingPalaceAgeMeta,
  silo: ReadingSiloId = 'nam-phai',
): ReadingPalaceSnapshot {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const cat = extractResidentPhuTinh(palace, 'cat', silo);
  const sat = extractResidentPhuTinh(palace, 'sat', silo);
  const sihua = extractPalaceNatalSihua(palace).map((t) => formatSihuaHostLabel(t.starName, t.transformVi));

  return {
    branchIndex: palace.branchIndex,
    branchVi: palace.branchVi,
    palaceName: palace.palaceName,
    ...(palace.isMenh ? { isMenh: true } : {}),
    ...(palace.isThan ? { isThan: true } : {}),
    voChinhDieu: palace.voChinhDieu || palace.majorStars.length === 0,
    tuanTrung: isBacPhai ? false : palace.tuanTrung,
    trietLo: isBacPhai ? false : palace.trietLo,
    directMajorStarsVi: palace.majorStars.map((s) => formatStarLabelLocalized(s, silo)),
    borrowedMajorStarsVi: palace.borrowedMajorStars.map((s) => formatStarLabelLocalized(s, silo)),
    catTinhVi: cat,
    satBaiTinhVi: sat,
    sihuaStarsVi: sihua,
    ...(!isBacPhai && palace.trangSinhLabel ? { trangSinhLabel: palace.trangSinhLabel } : {}),
    ...(!isBacPhai && palace.thaiTueLabel ? { thaiTueLabel: palace.thaiTueLabel } : {}),
    ...(ageMeta?.daiHanStartAge !== undefined ? { daiHanStartAge: ageMeta.daiHanStartAge } : {}),
    ...(ageMeta?.daiHanEndAge !== undefined ? { daiHanEndAge: ageMeta.daiHanEndAge } : {}),
  };
}

function buildTamPhuongFromPalaces(
  focus: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[],
  ageByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
  silo: ReadingSiloId = 'nam-phai',
): ReadingTamPhuongSnapshot | undefined {
  if (allPalaces.length < 12) return undefined;
  const oppIdx = getXungChieuIndex(focus.branchIndex);
  const triadIndices = getTamHopIndices(focus.branchIndex);
  const opp = findPalaceByBranch(allPalaces, oppIdx);
  const t1 = findPalaceByBranch(allPalaces, triadIndices[0]);
  const t2 = findPalaceByBranch(allPalaces, triadIndices[1]);

  const focusSnap = snapshotFromPalace(focus, ageByBranch?.[focus.branchIndex], silo);
  const oppSnap = opp ? snapshotFromPalace(opp, ageByBranch?.[opp.branchIndex], silo) : undefined;
  const triadSnaps = [t1, t2]
    .filter((p): p is TopicPalaceInput => Boolean(p))
    .map((p) => snapshotFromPalace(p, ageByBranch?.[p.branchIndex], silo));

  // Include focus palace's seated auxiliary stars (e.g. Văn Khúc/Văn Xương seated in Tài Bạch!) alongside aspect palaces
  const aspectSnaps = [focusSnap, ...(oppSnap ? [oppSnap] : []), ...triadSnaps];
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
  /sao mượn|xung\/hợp chiếu|hội chiếu|tam phương|hội tam hợp|tam hợp chiếu|tam hợp tại|đối cung|chiếu sang/i;

const DIRECT_RESIDENT_RE = /cư trực tiếp|tọa thủ/i;

const STRUCTURAL_RULE_RE =
  /phạm vi|đại hạn|tiểu hạn|lưu niên|mùa sinh|nạp âm|nhập cung|hạn năm|trục lưu niên|khung tiểu hạn/i;

const RULE_STAR_ABBREV_MAP: Readonly<Record<string, readonly string[]>> = {
  'hình': ['Thiên Hình'],
  'riêu': ['Thiên Riêu'],
  'y': ['Thiên Y'],
  'không': ['Địa Không', 'Thiên Không'],
  'kiếp': ['Địa Kiếp'],
  'kình': ['Kình Dương'],
  'đà': ['Đà La'],
  'hỏa': ['Hỏa Tinh'],
  'linh': ['Linh Tinh'],
  'xương': ['Văn Xương'],
  'khúc': ['Văn Khúc'],
  'khôi': ['Thiên Khôi'],
  'việt': ['Thiên Việt'],
  'tả': ['Tả Phù', 'Tả Phụ'],
  'hữu': ['Hữu Bật'],
  'lộc': ['Lộc Tồn', 'Hóa Lộc'],
  'mã': ['Thiên Mã'],
  'tử': ['Tử Vi'],
  'phủ': ['Thiên Phủ'],
  'vũ': ['Vũ Khúc'],
  'tướng': ['Thiên Tướng'],
  'liêm': ['Liêm Trinh'],
  'sát': ['Thất Sát'],
  'phá': ['Phá Quân'],
  'tham': ['Tham Lang'],
  'cơ': ['Thiên Cơ'],
  'nguyệt': ['Thái Âm'],
  'nhật': ['Thái Dương'],
  'đồng': ['Thiên Đồng'],
  'lương': ['Thiên Lương'],
  'cự': ['Cự Môn'],
  'khoa': ['Hóa Khoa'],
  'quyền': ['Hóa Quyền'],
  'kỵ': ['Hóa Kỵ'],
  'cô': ['Cô Thần'],
  'quả': ['Quả Tú'],
  'quang': ['Ân Quang'],
  'quý': ['Thiên Quý'],
  'long': ['Long Trì'],
  'phượng': ['Phượng Các'],
  'khốc': ['Thiên Khốc'],
  'hư': ['Thiên Hư'],
  'đào': ['Đào Hoa'],
  'hồng': ['Hồng Loan'],
  'hỷ': ['Thiên Hỷ'],
};

function expandRuleTermStarCandidates(term: string): readonly (readonly string[])[] {
  const clean = term.replace(/\([^)]*\)/g, '').trim();
  if (!clean) return [];
  if (/^(?:âm dương|ngũ hành|tứ thế|bản cung|tam hợp|cách cục|tứ hóa|tuần|triệt|vô chính diệu|trục |khung |đại hạn|tiểu hạn|lưu niên|giờ sinh)/i.test(clean)) {
    return [];
  }
  const parts = clean
    .split(/\s*[–—-]\s*|\s*,\s*|\s+và\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  const result: (readonly string[])[] = [];
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (RULE_STAR_ABBREV_MAP[lower]) {
      result.push(RULE_STAR_ABBREV_MAP[lower]!);
    } else if (!/^(?:âm dương|ngũ hành|bản cung|tam hợp|cách cục|tứ hóa|tuần|triệt|vô chính diệu)/i.test(part)) {
      result.push([part]);
    }
  }
  return result;
}

/**
 * DQ2 Exact Scope Classifier:
 * A combo rule may ONLY be tagged `(tọa thủ, <Palace>)` if ALL named stars
 * actually sit inside `<Palace>` AND the rule body/placement is NOT tam hợp / hội chiếu!
 * When any star sits in tam hợp or đối cung, emits `'tam hợp'` or `'hội chiếu'`
 * AND optionally clarifies seated vs converging stars cleanly.
 */
function classifyRuleScopeAndClarify(
  rule: EvidenceMatchedRule,
  primaryPalaces: readonly string[],
  allPalaces: readonly TopicPalaceInput[],
  cleanedBody: string,
): {
  readonly scopeLabel: 'tọa thủ' | 'tam hợp' | 'hội chiếu' | 'diện chiếu';
  readonly bodyPrefixVi?: string | undefined;
} {
  const borrowed = isRuleBorrowedOrAspect(rule, primaryPalaces);
  const bodySaysTamHop = /hội\s+tam\s+hợp|tam\s+hợp\s+tại|tam\s+hợp\s+hội/i.test(
    `${cleanedBody} ${rule.placementVi} ${rule.conditionVi}`,
  );
  const bodySaysConverging = /xung\s+chiếu\s+từ|hội\s+chiếu\s+từ|hội\s+chiếu|đối\s+cung/i.test(
    `${cleanedBody} ${rule.placementVi} ${rule.conditionVi}`,
  );

  const targetPalace = allPalaces.find((p) => p.palaceName === rule.palace);
  const starGroups = expandRuleTermStarCandidates(rule.term);

  if (targetPalace && starGroups.length > 0 && allPalaces.length >= 12) {
    const seatedNamesInTarget = new Set<string>();
    for (const s of [...targetPalace.majorStars, ...targetPalace.minorStars]) {
      seatedNamesInTarget.add(s.name.toLowerCase());
      if (s.sihuaTransform) seatedNamesInTarget.add(s.sihuaTransform.toLowerCase());
    }

    const oppIdx = getXungChieuIndex(targetPalace.branchIndex);
    const [t1Idx, t2Idx] = getTamHopIndices(targetPalace.branchIndex);
    const triadPalaces = [t1Idx, t2Idx]
      .map((idx) => findPalaceByBranch(allPalaces, idx))
      .filter((p): p is TopicPalaceInput => Boolean(p));
    const oppPalace = findPalaceByBranch(allPalaces, oppIdx);

    const seatedMatched: string[] = [];
    const convergingTriad: { readonly star: string; readonly fromPalace: string }[] = [];
    const convergingOpp: { readonly star: string; readonly fromPalace: string }[] = [];
    let hasUnseated = false;

    for (const candidates of starGroups) {
      const hitSeated = candidates.find((c) => seatedNamesInTarget.has(c.toLowerCase()));
      if (hitSeated) {
        seatedMatched.push(hitSeated);
        continue;
      }
      hasUnseated = true;
      let foundElsewhere = false;
      for (const tp of triadPalaces) {
        const tpNames = new Set(
          [...tp.majorStars, ...tp.minorStars].flatMap((s) =>
            s.sihuaTransform ? [s.name.toLowerCase(), s.sihuaTransform.toLowerCase()] : [s.name.toLowerCase()],
          ),
        );
        const hitTriad = candidates.find((c) => tpNames.has(c.toLowerCase()));
        if (hitTriad) {
          convergingTriad.push({ star: hitTriad, fromPalace: tp.palaceName });
          foundElsewhere = true;
          break;
        }
      }
      if (!foundElsewhere && oppPalace) {
        const oppNames = new Set(
          [...oppPalace.majorStars, ...oppPalace.minorStars].flatMap((s) =>
            s.sihuaTransform ? [s.name.toLowerCase(), s.sihuaTransform.toLowerCase()] : [s.name.toLowerCase()],
          ),
        );
        const hitOpp = candidates.find((c) => oppNames.has(c.toLowerCase()));
        if (hitOpp) {
          convergingOpp.push({ star: hitOpp, fromPalace: oppPalace.palaceName });
        }
      }
    }

    if (hasUnseated || bodySaysTamHop || bodySaysConverging) {
      const scopeLabel: 'tam hợp' | 'hội chiếu' | 'diện chiếu' =
        bodySaysTamHop || convergingTriad.length > 0
          ? 'tam hợp'
          : borrowed
            ? 'diện chiếu'
            : 'hội chiếu';
      if (seatedMatched.length > 0 && (convergingTriad.length > 0 || convergingOpp.length > 0)) {
        // Avoid redundant em-dash double clause (e.g. chart-2:L47 Hình – Riêu – Y) when cleanedBody
        // already explicitly names both `tọa thủ` and `hội chiếu`/`xung chiếu`/`tam hợp` with palace+Chi!
        const bodyAlreadySpecifiesScope =
          /tọa thủ/i.test(cleanedBody) &&
          /(?:hội chiếu|xung chiếu|tam hợp|từ cung)/i.test(cleanedBody);
        if (bodyAlreadySpecifiesScope) {
          return { scopeLabel };
        }
        const convBits = [...convergingTriad, ...convergingOpp].map(
          (x) => `${x.star} từ ${x.fromPalace}`,
        );
        return {
          scopeLabel,
          bodyPrefixVi: `${seatedMatched.join(' – ')} tọa thủ ${rule.palace}, hội ${joinListVi(convBits)}`,
        };
      }
      return { scopeLabel };
    }
  }

  if (bodySaysTamHop) return { scopeLabel: 'tam hợp' };
  if (bodySaysConverging) return { scopeLabel: borrowed ? 'diện chiếu' : 'hội chiếu' };
  if (borrowed) return { scopeLabel: 'diện chiếu' };
  return { scopeLabel: 'tọa thủ' };
}

export function isRuleBorrowedOrAspect(
  rule: EvidenceMatchedRule,
  primaryPalaces: readonly string[],
): boolean {
  // Vô Chính Diệu structural rule anchored directly on a primary palace (e.g. II.6.1.61 / II.7.63 / II.12.56)
  // describes the primary palace itself (even though placementVi mentions đối cung / sao mượn chiếu).
  if (
    /^Cung\s+[^\n]{1,32}Vô Chính Diệu/i.test(rule.placementVi) &&
    (primaryPalaces.length === 0 || primaryPalaces.some((p) => rule.palace.includes(p)))
  ) {
    return false;
  }
  // If `conditionVi` explicitly confirms direct residence (`tọa thủ` / `cư trực tiếp`) on a primary palace
  // without citing borrowed/aspect stars (even if that primary palace is VCD so `placementVi` mentions `đối cung`),
  // classify as direct (`false` = `tọa thủ`), NOT `diện chiếu`!
  if (
    DIRECT_RESIDENT_RE.test(rule.conditionVi) &&
    !/sao mượn|xung\/hợp chiếu|hội chiếu|đối cung|chiếu sang/i.test(rule.conditionVi) &&
    (primaryPalaces.length === 0 || primaryPalaces.some((p) => rule.palace.includes(p)))
  ) {
    return false;
  }
  // If `placementVi` itself explicitly states direct residence (`tọa thủ` / `cư trực tiếp`) and NOT borrowed/aspect,
  // do NOT let `conditionVi` (e.g. "tam phương sạch sát tinh") misclassify a resident star as `diện chiếu`!
  if (DIRECT_RESIDENT_RE.test(rule.placementVi) && !BORROWED_OR_ASPECT_RE.test(rule.placementVi)) {
    if (primaryPalaces.length > 0 && !primaryPalaces.some((p) => rule.palace.includes(p))) {
      return true;
    }
    return false;
  }
  if (BORROWED_OR_ASPECT_RE.test(rule.placementVi)) {
    return true;
  }
  if (/sao mượn|xung\/hợp chiếu|hội chiếu|đối cung|chiếu sang/i.test(rule.conditionVi)) {
    return true;
  }
  if (primaryPalaces.length > 0 && !primaryPalaces.some((p) => rule.palace.includes(p))) {
    return true;
  }
  return false;
}

const HIGH_PRIORITY_STAR_OR_SIHUA_TERM_RE =
  /Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Tam Trùng Kỵ|Song Trùng Kỵ|Song Kỵ|Hóa Kỵ|Hóa Lộc|Hóa Quyền|Hóa Khoa|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Vô Chính Diệu/i;

const MINOR_BAC_SI_RING_RULE_RE =
  /^(?:Tướng Quân|Bác Sĩ|Lực Sĩ|Thanh Long|Tiểu Hao|Tấu Thư|Phi Liêm|Hỷ Thần|Bệnh Phù|Đại Hao|Phục Binh|Quan Phủ|Long Trì|Phượng Các|Tam Thai|Bát Tọa|Thai Phụ|Phong Cáo)\b/i;

function isMinorBacSiHeadlineRule(rule: EvidenceMatchedRule): boolean {
  return MINOR_BAC_SI_RING_RULE_RE.test(rule.term) && !HIGH_PRIORITY_STAR_OR_SIHUA_TERM_RE.test(rule.term);
}

function isTuongQuanAnnualRule(rule: EvidenceMatchedRule): boolean {
  return (
    /Tướng Quân\s+nhập\s+hạn/i.test(rule.term) ||
    rule.section === 'III.3.2.39' ||
    rule.ruleId.includes('3.3.2.39')
  );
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
  // Classical Tử Vi star priority hierarchy: 14 Chính tinh, Tứ Hóa (Song Kỵ/Hóa Kỵ/Lộc/Quyền/Khoa),
  // and Lục Sát (Kình Dương, Đà La, Hỏa/Linh, Không/Kiếp) ALWAYS outrank minor Bác Sĩ ring stars like Tướng Quân!
  if (isTuongQuanAnnualRule(rule)) {
    score -= 85;
  } else if (HIGH_PRIORITY_STAR_OR_SIHUA_TERM_RE.test(rule.term)) {
    score += 40;
  } else if (isMinorBacSiHeadlineRule(rule)) {
    score -= /Tướng Quân/i.test(rule.term) ? 85 : 55;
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

function formatStarInlineNoParen(starLabel: string): string {
  return starLabel.replace(/\s*\(([^()]+)\)/g, ' – $1');
}

function describeSnapshotCompact(
  snap: ReadingPalaceSnapshot,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const marks = isBacPhai ? [] : [snap.tuanTrung ? 'Tuần' : '', snap.trietLo ? 'Triệt' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? ` · ${marks.join(' & ')}` : '';
  if (!snap.voChinhDieu && snap.directMajorStarsVi.length > 0) {
    const starsFlat = snap.directMajorStarsVi
      .map((s) => formatStarInlineNoParen(isBacPhai ? stripBrightnessForBacPhai(s) : localizeRawBrightnessInProse(s, silo)))
      .join(', ');
    return `${snap.palaceName} (${snap.branchVi}: ${starsFlat}${markSuffix})`;
  }
  if (snap.borrowedMajorStarsVi.length > 0) {
    const borrowedClean = snap.borrowedMajorStarsVi
      .map((s) => (isBacPhai ? stripBrightnessForBacPhai(s) : localizeRawBrightnessInProse(s, silo)))
      .join(' – ');
    return isBacPhai
      ? `${snap.palaceName} (${snap.branchVi}) Vô Chính Diệu — đối cung xung chiếu ${borrowedClean}`
      : `${snap.palaceName} (${snap.branchVi}) Vô Chính Diệu — mượn chiếu ${borrowedClean}${markSuffix}`;
  }
  return `${snap.palaceName} (${snap.branchVi}) Vô Chính Diệu${markSuffix}`;
}

const SLASH_BRANCH_GROUPS: readonly (readonly string[])[] = [
  ['Hợi', 'Tý', 'Ngọ'],
  ['Thìn', 'Tuất'],
  ['Tý', 'Ngọ'],
  ['Dần', 'Thân'],
  ['Mão', 'Dậu'],
  ['Tỵ', 'Hợi'],
  ['Sửu', 'Mùi'],
];

const ALL_SAT_FOR_CONDITIONAL_CHECK: ReadonlySet<string> = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Kiếp Sát',
  'Đại Hao',
  'Tiểu Hao',
]);

/**
 * Resolves any leftover textbook slash-branches (`Thìn/Tuất`, `Hợi/Tý/Ngọ`),
 * unresolved conditionals (`khi sạch sát tinh`, `khi sạch Không–Kiếp`),
 * and `cư trực tiếp cung nhập hạn` mismatch on borrowed/aspect rules against
 * the actual chart's palaces & resident/axis stars (Gen-4 P0-3).
 */
function resolveRuleBranchAndConditionals(
  text: string,
  rule: EvidenceMatchedRule,
  allPalaces: readonly TopicPalaceInput[],
  isBorrowed: boolean,
  lifeStageOrAge?: LifeStageId | number,
): string {
  let out = calibratePalaceAndAgeCue(text, rule.palace, lifeStageOrAge);
  const targetPalace = allPalaces.find((p) => p.palaceName === rule.palace);

  // 1. Resolve `cư trực tiếp cung nhập hạn` when rule is diện chiếu / hội chiếu
  if (isBorrowed) {
    out = out.replace(/cư\s+trực\s+tiếp\s+cung\s+nhập\s+hạn/gi, 'chiếu về cung nhập hạn');
  }

  // 2. Resolve slash-branch lists to the actual palace branch
  if (targetPalace?.branchVi) {
    const actualBranch = targetPalace.branchVi;
    for (const group of SLASH_BRANCH_GROUPS) {
      if (group.includes(actualBranch)) {
        const re = new RegExp(group.join('\\/'), 'g');
        out = out.replace(re, actualBranch);
      }
    }
  }

  // 3. Resolve `khi sạch Không–Kiếp` and `khi sạch sát tinh` against actual chart stars
  // CR #35: Only resolve when actual palace evidence is provided! When `allPalaces` is omitted / incomplete,
  // preserve conditional phrasing honestly instead of asserting verified absence; when adverse stars ARE present,
  // rewrite the full clause honestly with a concessive qualifier.
  if (/khi\s+sạch\s+Không[–-]Kiếp/i.test(out) && targetPalace && allPalaces.length >= 12) {
    const axisBranches = new Set([
      targetPalace.branchIndex,
      getXungChieuIndex(targetPalace.branchIndex),
      ...getTamHopIndices(targetPalace.branchIndex),
    ]);
    const kkStars = new Set<string>();
    for (const p of allPalaces) {
      if (!axisBranches.has(p.branchIndex)) continue;
      for (const s of p.minorStars) {
        if (s.name === 'Địa Không' || s.name === 'Địa Kiếp') kkStars.add(s.name);
      }
    }
    if (kkStars.size > 0) {
      const kkLabel = joinListVi([...kkStars]);
      out = out.replace(
        /([^.;!?\n,;]*?)khi\s+sạch\s+Không[–-]Kiếp/gi,
        (_m, prefix: string) => {
          const cleanPrefix = prefix.replace(/[,;:\s]+$/, '').trim();
          return cleanPrefix
            ? `${cleanPrefix} ở trạng thái thuận, song trục đang vướng ${kkLabel} nên cần giữ kỷ luật chặt`
            : `thực tế trục đang vướng ${kkLabel} nên cần giữ kỷ luật chặt`;
        },
      );
    } else {
      out = out.replace(
        /khi\s+sạch\s+Không[–-]Kiếp/gi,
        'do không vướng Địa Không hay Địa Kiếp trên trục nên giữ được độ ổn định rõ rệt',
      );
    }
  }

  if (/khi\s+sạch\s+sát\s+tinh/i.test(out) && targetPalace) {
    const localSat = targetPalace.minorStars
      .map((s) => s.name)
      .filter((n) => ALL_SAT_FOR_CONDITIONAL_CHECK.has(n));
    if (localSat.length > 0) {
      const satLabel = joinListVi(localSat.slice(0, 2));
      out = out.replace(
        /([^.;!?\n,;]*?)khi\s+sạch\s+sát\s+tinh/gi,
        (_m, prefix: string) => {
          const cleanPrefix = prefix.replace(/[,;:\s]+$/, '').trim();
          return cleanPrefix
            ? `${cleanPrefix} ở thế sạch sao cản, song bản cung có ${satLabel} nên cần quản trị phát sinh`
            : `bản cung đang có ${satLabel} đồng cung nên cần quản trị phát sinh`;
        },
      );
    } else {
      out = out.replace(
        /khi\s+sạch\s+sát\s+tinh/gi,
        'do không bị sát tinh cản phá trực tiếp nên nhịp xoay chuyển khá thông suốt',
      );
    }
  }

  return out;
}

function cleanRuleMeaning(
  rule: EvidenceMatchedRule,
  allPalaces: readonly TopicPalaceInput[] = [],
  isBorrowed = false,
  lifeStageOrAge?: LifeStageId | number,
): string {
  const base = stripRepeatedDisclaimers(rule.meaningVi)
    .replace(
      /^(?:Nguồn|Sách|Tân Biên)\s+(?:đánh giá|ghi nhận|mô tả|nêu rõ|nêu|lưu ý|xếp|xét|gợi ý|gợi|nhấn mạnh|nhấn|đề cập|liên hệ|bàn đến|nhận xét|nhìn nhận|cảnh báo|cho rằng|chỉ ra)\s+(?:rằng\s+)?/i,
      '',
    )
    .replace(
      /^(?:Đây là|Bố cục này\s+(?:lưu ý|cho thấy|gợi ý|mở ra|nhấn mạnh)|Bố cục sao\s+(?:mở ra|cho thấy|lưu ý|gợi ý|nêu rõ)|Thế sao(?:\s+này)?\s+(?:mở ra|cho thấy|lưu ý|gợi ý|xem|nhấn mạnh)|Cấu trúc sao\s+(?:cho thấy|nêu rõ|mở ra|lưu ý|gợi ý)|Cách cục này\s+(?:cho thấy|mở ra|lưu ý))\s+(?:rằng\s+)?/i,
      '',
    )
    .replace(/^Đây là\s+/i, '')
    .replace(/^Theo cách đọc này,\s*/i, '')
    .replace(/^Cách đọc này\s+/i, '')
    .trim();
  return resolveRuleBranchAndConditionals(base, rule, allPalaces, isBorrowed, lifeStageOrAge);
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
  allPalaces: readonly TopicPalaceInput[] = [],
  lifeStageOrAge?: LifeStageId | number,
): string {
  const meaning = cleanRuleMeaning(rule, allPalaces, isBorrowed, lifeStageOrAge);
  if (!meaning || isBareLeadInStub(meaning)) return '';

  const normTerm = rule.term.toLowerCase().trim();
  const normMeaning = meaning.toLowerCase();
  const alreadyMentionsTerm =
    (normTerm.length >= 3 &&
      (normMeaning.startsWith(normTerm) || normMeaning.slice(0, 48).includes(normTerm))) ||
    (normTerm.includes('vô chính diệu') && normMeaning.includes('vô chính diệu'));
  const startsWithFullClause =
    /^(?:cung |tại |dù |nếu |khi |người |nguyên tắc |cực |về |việc |năm |bố cục |cấu trúc |thế sao |đây là |dễ |thường |có thể |mệnh |phúc đức |quan lộc |tài bạch |điền trạch |phu thê |thiên di |tật ách |phụ mẫu |huynh đệ |tử tức |nô bộc |vô chính diệu )/i.test(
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
  const palaceTaiRe = new RegExp(`tại\\s+(?:cung\\s+)?${escapeStarRe(rule.palace)}(?![\\p{L}\\p{N}])`, 'iu');
  const meaningHasTaiPalace = palaceTaiRe.test(meaning);
  if (startsWithFullClause) {
    const strippedLead = meaning.replace(/^(?:thế sao|cấu trúc sao|bố cục sao)\s+/i, '').trim();
    const clauseText = lowerFirstVi(strippedLead || meaning);
    const placePart = meaningHasTaiPalace ? '' : ` tại ${rule.palace}`;
    if (/^(?:dễ |thường |có thể )/i.test(clauseText)) {
      return ensureSentence(`Thế ${rule.term}${placePart} ${clauseText}`);
    }
    if (/^(?:dù |tuy |nếu |khi |người |việc |cung |tại )/i.test(clauseText)) {
      return ensureSentence(`Thế ${rule.term}${placePart} gợi mở rằng ${clauseText}`);
    }
    return ensureSentence(`Thế ${rule.term}${placePart} cho thấy ${clauseText}`);
  }

  const connectors = meaningHasTaiPalace
    ? [
        `thế ${rule.term} mở ra ${lowerFirstVi(meaning)}`,
        `thế ${rule.term} gợi ${lowerFirstVi(meaning)}`,
        `${rule.term} mang sắc thái ${lowerFirstVi(meaning)}`,
      ]
    : [
        `thế ${rule.term} tại ${rule.palace} mở ra ${lowerFirstVi(meaning)}`,
        `thế ${rule.term} tại ${rule.palace} gợi ${lowerFirstVi(meaning)}`,
        `tại ${rule.palace}, ${rule.term} mang sắc thái ${lowerFirstVi(meaning)}`,
      ];
  return ensureSentence(connectors[variantIndex % connectors.length]!);
}

// ---------------------------------------------------------------------------
// Independent Bát Tự Cross-Check Block (Sanitized, Zero Tuple Echoes,
// Phù Ức & Active Đại Vận Parity!)
// ---------------------------------------------------------------------------

/**
 * Removes balanced parenthetical groups immediately following a marker (like `Bát Tự (`)
 * when those groups merely echo `(nhật chủ X (...), trụ tháng Y (...))` or `(lưu niên ...)`
 * already explained in `summaryVi`. Handles nested parens safely!
 */
function stripBaziParentheticalEcho(text: string): string {
  const markers = ['Bát Tự (', 'bát tự (', 'Tứ Trụ (', 'nền Bát Tự ('];
  let out = text;
  for (const marker of markers) {
    let searchFrom = 0;
    while (true) {
      const idx = out.indexOf(marker, searchFrom);
      if (idx < 0) break;
      const openIdx = idx + marker.length - 1;
      let depth = 0;
      let closeIdx = -1;
      for (let i = openIdx; i < out.length; i++) {
        if (out[i] === '(') depth++;
        else if (out[i] === ')') {
          depth--;
          if (depth === 0) {
            closeIdx = i;
            break;
          }
        }
      }
      if (closeIdx < 0) break;
      const inner = out.slice(openIdx + 1, closeIdx);
      const isTupleEcho =
        /nhật chủ|trụ tháng|lưu niên\s*\d{4}|lục xung|lục hợp|lục hại|lục phá|tự hình|tương hình|bán tam hợp/i.test(
          inner,
        );
      if (isTupleEcho) {
        const prefix = out.slice(0, openIdx).trimEnd();
        const suffix = out.slice(closeIdx + 1);
        out = `${prefix}${suffix}`;
        searchFrom = prefix.length;
      } else {
        searchFrom = closeIdx + 1;
      }
    }
  }
  // Also collapse verbose repeated chi-relation echo inside practicalShiftVi:
  // "từ lục xung X (chi ngày–chi năm); bán tam hợp Y (chi ngày–chi tháng) bên cạnh" -> "từ nhịp tương tác chi ngày bên cạnh"
  out = out.replace(
    /tín hiệu từ (?:lục (?:xung|hợp|hại|phá)|tự hình|tương hình|bán tam hợp)[^.\n]{10,160}?bên cạnh/gi,
    'tín hiệu tương tác chi ngày bên cạnh',
  );
  return out
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function normalizeTopicPhrasesForYear(text: string, targetYear?: number): string {
  const yearPhrase = targetYear ? `trong vận trình năm ${targetYear}` : 'trong vận trình năm đang xét';
  return text
    .replace(/trên chủ đề Theo năm này/gi, yearPhrase)
    .replace(/trên chủ đề Bản thân này/gi, 'ở nền tảng bản thân')
    .replace(/trên chủ đề Tài[–-]Điền này/gi, 'ở mạch tài chính và điền sản')
    .replace(/trên chủ đề Nghề nghiệp này/gi, 'trong đường sự nghiệp')
    .replace(/trên chủ đề Tình cảm này/gi, 'trong đời sống tình cảm')
    .replace(/trên chủ đề Tật Ách này/gi, 'về nhịp sinh hoạt và phục hồi');
}

function buildBaziBlockFromPacket(
  packet: ReadingEvidencePacket,
  domainId: CoreChapterDomain,
  spine?: ChartNarrativeSpineV2,
  targetYear?: number,
): ChapterBaziBlockV2 | undefined {
  const cc = packet.crossCheck;
  if (!cc) return undefined;
  // Keep full `dieuHauNoteVi` ONLY in Chapter 1 (`ban-than`) to prevent 3x verbatim echo across `ban-than` / `tat-ach` / `theo-nam`!
  const includeDieuHauNote = domainId === 'ban-than' && Boolean(cc.dieuHauNoteVi);

  let rawSummary = normalizeTopicPhrasesForYear(stripRepeatedDisclaimers(cc.baziSummaryVi), targetYear);

  // Parity guard (Ch 1): if upstream baziSummaryVi omitted Phù Ức but spine carries it, append cleanly!
  if (
    domainId === 'ban-than' &&
    spine?.baziPhuUcDungThanVi &&
    !/Dụng Thần/i.test(rawSummary)
  ) {
    rawSummary = `${rawSummary} ${sanitizeConsumerProse(spine.baziPhuUcDungThanVi)}`;
  }

  // Parity guard (Ch 6): weave active Bát Tự Đại Vận directly into Ch 6 Đối chiếu Bát Tự prose
  // if an explicit `đại vận ... <labelVi>` mention is not already present (don't confuse bare Lưu Niên Can-Chi!).
  if (domainId === 'theo-nam' && spine?.activeBaziDaiVan?.labelVi) {
    const dv = spine.activeBaziDaiVan;
    const escapedDvLabel = dv.labelVi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const alreadyMentionsDaiVan = new RegExp(`đại\\s+vận[^.\\n]{0,48}${escapedDvLabel}`, 'i').test(rawSummary);
    if (!alreadyMentionsDaiVan) {
      const ageTag =
        dv.startAge !== undefined && dv.endAge !== undefined ? ` (${dv.startAge}–${dv.endAge} tuổi Âm)` : '';
      const godTag = dv.tenGodVi ? ` hành khí ${dv.tenGodVi}` : '';
      rawSummary = `${rawSummary} Đặt trên nền Đại Vận Bát Tự ${dv.labelVi}${ageTag}${godTag}, cần cân nhịp vận 10 năm cùng Lưu Niên ${targetYear ?? ''}.`;
    }
  }

  const summaryBudget =
    domainId === 'ban-than' ? 100 : domainId === 'theo-nam' ? 76 : domainId === 'tinh-cam' ? 80 : 74;
  let cleanSummary = trimClauseToWordBudget(rawSummary, summaryBudget);
  // Protect Phù Ức (Dụng Thần / Hỷ Thần / Kỵ Thần) AND Phù Ức vs Điều Hậu bridge sentences in Ch 1 from ever being trimmed off!
  // Prefer the original sentences from `rawSummary` (preserving exact `Kỵ Thần: ...` and bridge wording),
  // falling back to `spine.baziPhuUcDungThanVi` only when `rawSummary` carries none.
  const bridgeRe = /Phù Ức[\s\S]*Điều Hậu|không mâu thuẫn|không triệt tiêu|không đối nghịch/i;
  const missingBridge = domainId === 'ban-than' && bridgeRe.test(rawSummary) && !bridgeRe.test(cleanSummary);
  if (
    domainId === 'ban-than' &&
    (missingBridge ||
      !/Dụng Thần/i.test(cleanSummary) ||
      (/Kỵ Thần/i.test(rawSummary) && !/Kỵ Thần/i.test(cleanSummary)))
  ) {
    const rawSents = rawSummary.split(/(?<=[.!?])\s+/).filter(Boolean);
    const rawPhuUcSent = rawSents.find((s) => /Dụng Thần|Kỵ Thần/i.test(s));
    const rawBridgeSent = rawSents.find((s) => s !== rawPhuUcSent && bridgeRe.test(s));
    const protectedPhuUc = rawPhuUcSent
      ? ensureSentence(rawPhuUcSent)
      : spine?.baziPhuUcDungThanVi
        ? ensureSentence(sanitizeConsumerProse(spine.baziPhuUcDungThanVi))
        : '';
    const protectedBridge = rawBridgeSent ? ensureSentence(rawBridgeSent) : '';
    const protectedBlock = [protectedPhuUc, protectedBridge].filter(Boolean).join(' ').trim();
    if (protectedBlock) {
      const protWords = countWordsVi(protectedBlock);
      const withoutProt = rawSents
        .filter((s) => s !== rawPhuUcSent && s !== rawBridgeSent)
        .join(' ')
        .trim();
      const targetCh1Budget = protectedBridge ? 112 : summaryBudget;
      const remCh1 = targetCh1Budget - protWords;
      const leadTrim =
        withoutProt && remCh1 >= 18
          ? trimClauseToWordBudget(withoutProt, remCh1)
          : withoutProt
            ? trimClauseToWordBudget(withoutProt, 24)
            : '';
      cleanSummary = ensureSentence([leadTrim, protectedBlock].filter(Boolean).join(' '));
    }
  }
  // Protect Đại Vận Bát Tự AND exact causal reconciliation sentences (Hợi–Mão–Mùi / Ngọ–Ngọ tự hình / Ngọ–Tý xung / Dụng Thần Hỏa thông quan) in Ch 6!
  const ch6CausalPatterns: readonly RegExp[] = [
    /Hợi[–-]Mão[–-]Mùi|tam hợp[^.\n]*Mộc/i,
    /Ngọ[–-]Ngọ[^.\n]*tự hình|tự hình[^.\n]*Ngọ[–-]Ngọ/i,
    /(?:xung[^.,;]*Tý|Tý[–-]Ngọ|Ngọ[–-]Tý)/i,
    /(?:Dụng Thần|thông quan)[^.\n]*Hỏa|Hỏa[^.\n]*(?:Dụng Thần|thông quan)/i,
    /Quan[–-]Sát hỗn tạp/i,
  ];
  const missingCausalPatterns =
    domainId === 'theo-nam'
      ? ch6CausalPatterns.filter((re) => re.test(rawSummary) && !re.test(cleanSummary))
      : [];
  const missingDv =
    domainId === 'theo-nam' &&
    Boolean(spine?.activeBaziDaiVan?.labelVi) &&
    !cleanSummary.includes(spine!.activeBaziDaiVan!.labelVi);
  if (domainId === 'theo-nam' && (missingCausalPatterns.length > 0 || missingDv)) {
    const dv = spine?.activeBaziDaiVan;
    const rawSents = rawSummary.split(/(?<=[.!?])\s+/).filter(Boolean);
    const chosen = new Set<string>();
    for (const re of ch6CausalPatterns) {
      if (!re.test(rawSummary)) continue;
      const hit = rawSents.find((s) => re.test(s));
      if (hit) chosen.add(hit);
    }
    if (dv?.labelVi) {
      const dvHit = rawSents.find((s) => s.includes(dv.labelVi));
      if (dvHit) chosen.add(dvHit);
    }
    const mustKeepSents = rawSents.filter((s) => chosen.has(s)).map((s) => ensureSentence(s));
    if (dv?.labelVi && !mustKeepSents.some((s) => s.includes(dv.labelVi))) {
      mustKeepSents.push(
        ensureSentence(
          `Trên nền Đại Vận Bát Tự ${dv.labelVi}${dv.tenGodVi ? ` (${dv.tenGodVi})` : ''}, cần cân nhịp vận 10 năm cùng Lưu Niên ${targetYear ?? ''}`,
        ),
      );
    }
    // When NO causal pattern was missing (only Đại Vận got clipped on an ordinary chart), stay compact inside summaryBudget!
    if (missingCausalPatterns.length === 0 && dv?.labelVi) {
      const dvSentRaw = rawSents.find((s) => s.includes(dv.labelVi));
      const compactDv =
        dvSentRaw && countWordsVi(dvSentRaw) <= 28
          ? ensureSentence(dvSentRaw)
          : ensureSentence(
              `Trên nền Đại Vận Bát Tự ${dv.labelVi}${dv.tenGodVi ? ` (${dv.tenGodVi})` : ''}, cần cân nhịp vận 10 năm cùng Lưu Niên ${targetYear ?? ''}`,
            );
      const nonDvText = rawSents.filter((s) => s !== dvSentRaw).join(' ').trim() || rawSummary;
      const leadTrim = trimClauseToWordBudget(nonDvText, Math.max(44, summaryBudget - countWordsVi(compactDv)));
      cleanSummary = ensureSentence(`${leadTrim} ${compactDv}`);
    } else {
      const mustBlock = mustKeepSents.join(' ').trim();
      if (mustBlock) {
        const restSents = rawSents.filter((s) => !chosen.has(s));
        const remainingBudget = 104 - countWordsVi(mustBlock);
        const restTrim =
          restSents.length > 0 && remainingBudget >= 18
            ? trimClauseToWordBudget(restSents.join(' '), remainingBudget)
            : '';
        cleanSummary = ensureSentence([restTrim, mustBlock].filter(Boolean).join(' '));
      }
    }
  }

  // Strip redundant tuple echoes & rewrite any hanging `"Tác động tới gợi ý thực hành: vì cả ..."`
  // AND fuse redundant Bát Tự echo pairs (`Hai hệ cho hai góc nhìn...` + `Tác động tới gợi ý thực hành...`)!
  const rawShiftSanitized = stripBaziParentheticalEcho(
    normalizeTopicPhrasesForYear(stripRepeatedDisclaimers(cc.practicalShiftVi), targetYear),
  );
  const rawComparisonSanitized =
    cc.comparisonSummaryVi && (cc.verdict === 'cung_huong' || cc.verdict === 'khac_huong')
      ? stripBaziParentheticalEcho(
          normalizeTopicPhrasesForYear(stripRepeatedDisclaimers(cc.comparisonSummaryVi), targetYear),
        )
          .replace(
            /^Hai hệ cho hai góc nhìn khác nhau trên cùng câu hỏi:\s*/i,
            'Hai môn chỉ hai chiều khác nhau: ',
          )
          .replace(
            /\s*Không gộp thành một điểm trung bình;\s*nên đọc song song cả hai điều kiện nguồn\.?/gi,
            ' Giữ song song cả hai chiều để vừa nắm cửa mở vừa phòng chỗ hở.',
          )
          .replace(
            /\s*Không gộp thành một điểm trung bình\.?/gi,
            '',
          )
      : undefined;

  const synthesizeActionableShift = (rawShift: string, hasComparison: boolean): string => {
    let s = rawShift;
    // If shift starts with `"Tác động tới gợi ý thực hành: ..."` and repeats the Tử Vi vs Bát Tự comparison,
    // extract the concrete actionable clause (`phần gợi ý ...` / `nên ...` / `có thể ...` / `ưu tiên ...`)
    // so there is ZERO hanging `"vì cả cung ..."` fragment and ZERO echo with `comparisonSummaryVi`!
    const actionClauseMatch = s.match(
      /,\s*((?:phần\s+gợi\s+ý|nên\s+phần\s+gợi\s+ý|có\s+thể|ưu\s+tiên|giữ|tập\s+trung|cần)[^.!?]+[.!?]?)/i,
    );
    if (/^Tác động tới gợi ý thực hành\s*:/i.test(s)) {
      if (actionClauseMatch?.[1]) {
        const extracted = actionClauseMatch[1]
          .replace(/^nên\s+phần\s+gợi\s+ý\s+/i, '')
          .replace(/^phần\s+gợi\s+ý\s+/i, '')
          .trim();
        s = `Hướng thực hành: ${extracted}`;
      } else {
        // Fallback complete sentence with explicit subject + predicate + actionable takeaway
        const domainFallback: Readonly<Record<CoreChapterDomain, { readonly same: string; readonly diff: string }>> = {
          'ban-than': {
            same: 'Hướng thực hành: hai hệ đồng quy nên giữ nhất quán nhịp rèn nền kỷ luật và tránh đổi hướng theo cảm xúc ngắn hạn.',
            diff: 'Hướng thực hành: đặt hai tín hiệu song song, tận dụng mặt vững của nền bản mệnh đồng thời giữ khoảng dừng kiểm chứng trước bước ngoặt.',
          },
          nghe: {
            same: 'Hướng thực hành: hai hệ đồng quy về hướng nghề nghiệp, nên bám lộ trình chuyên môn có chuẩn mực đối chiếu rõ ràng theo từng chặng.',
            diff: 'Hướng thực hành: thử nghiệm bước mở rộng nghề nghiệp theo từng nấc ngắn có mốc kiểm chứng để dung hòa hai tín hiệu trái chiều.',
          },
          'tai-dien': {
            same: 'Hướng thực hành: hai hệ cùng chỉ một nhịp tài chính, nên giữ kỷ luật ngân sách và tách bạch lớp tích sản lõi với phần xoay vòng.',
            diff: 'Hướng thực hành: giữ tỷ trọng quỹ dự phòng vững và kiểm chứng thanh khoản kỹ trước mọi quyết định tài sản khó đảo ngược.',
          },
          'tinh-cam': {
            same: 'Hướng thực hành: hai hệ đồng điệu về mạch tình cảm, nên duy trì nhịp trao đổi minh bạch và thống nhất kỳ vọng thực tế từ sớm.',
            diff: 'Hướng thực hành: đọc song song cả hai góc nhìn, làm chậm cam kết lớn và giữ đối thoại tôn trọng khi phát sinh khác biệt.',
          },
          'theo-nam': {
            same: 'Hướng thực hành: hai hệ cùng nhấn mạnh nhịp vận năm, nên bám trục ưu tiên lõi và chốt gọn từng mốc hành động.',
            diff: 'Hướng thực hành: chia kế hoạch năm thành từng chặng ngắn có phương án dự phòng để dung hòa lực thuận và điểm cản của hai hệ.',
          },
        };
        s = cc.verdict === 'cung_huong' ? domainFallback[domainId].same : domainFallback[domainId].diff;
      }
    } else if (hasComparison && /^vì\s+cả\s+/i.test(s)) {
      if (actionClauseMatch?.[1]) {
        s = `Hướng thực hành: ${actionClauseMatch[1].replace(/^phần\s+gợi\s+ý\s+/i, '').trim()}`;
      }
    }
    return trimClauseToWordBudget(s, domainId === 'ban-than' || domainId === 'theo-nam' ? 20 : 34);
  };

  // Fuse redundant comparison + shift when verdict is `cung_huong` / `khac_huong`
  const cleanComparison = rawComparisonSanitized
    ? trimClauseToWordBudget(rawComparisonSanitized, 38)
    : undefined;
  const cleanShift = synthesizeActionableShift(rawShiftSanitized, Boolean(cleanComparison));

  // If cleanComparison and cleanShift are still near-identical after trimming, drop comparisonSummaryVi
  const keepComparison =
    cleanComparison &&
    fingerprintText(cleanComparison) !== fingerprintText(cleanShift)
      ? cleanComparison
      : undefined;

  return {
    verdict: cc.verdict,
    verdictLabelVi: sanitizeConsumerProse(cc.verdictLabelVi),
    tuviDirection: cc.tuviDirection,
    baziDirection: cc.baziDirection,
    summaryVi: cleanSummary,
    ...(keepComparison ? { comparisonSummaryVi: keepComparison } : {}),
    practicalShiftVi: cleanShift,
    baziSourceId: cc.baziSourceId,
    baziSourceVi: stripInternalCorpusMarkers(cc.baziSourceVi),
    flipConditionVi: sanitizeConsumerProse(cc.flipConditionVi),
    ...(includeDieuHauNote && cc.dieuHauNoteVi
      ? {
          dieuHauNoteVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.dieuHauNoteVi), 20),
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
  lifeStage: LifeStageId,
  targetYear?: number,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const primary = palaces[0];
  const secondary = isBacPhai && id === 'theo-nam' ? undefined : palaces[1];
  if (!primary) {
    switch (id) {
      case 'ban-than':
        return 'Cốt cách và mạch phát triển dài hạn của lá số mở ra từ cấu trúc cung Mệnh và Phúc Đức.';
      case 'nghe':
        return 'Định hướng sự nghiệp và cách tạo lập vị thế công việc neo vào trục cung Quan Lộc.';
      case 'tai-dien':
        return 'Cách vận hành dòng tiền và tích lũy điền sản được đọc trên trục Tài Bạch – Điền Trạch.';
      case 'tinh-cam':
        return lifeStage === 'youth'
          ? 'Sắc thái tình cảm và tiêu chuẩn tìm người đồng hành dài lâu phản chiếu trực tiếp qua cung Phu Thê.'
          : 'Bức tranh hôn nhân và sự đồng hành dài hạn phản chiếu trực tiếp qua cung Phu Thê.';
      case 'theo-nam':
        return isBacPhai
          ? `Vận trình năm ${targetYear ?? 'đang xét'} mở ra trên nền Đại Vận hiện hành phối hợp cùng Lưu Niên và Tứ Hóa phi cung.`
          : `Vận trình năm ${targetYear ?? 'đang xét'} mở ra trên nền Đại Hạn hiện hành phối hợp với Lưu Niên và Tiểu Hạn.`;
    }
  }

  const p1 = describePalaceFactualHeader(primary, silo);
  const p2 = secondary ? describePalaceFactualHeader(secondary, silo) : '';
  const v = primary.branchIndex % 4;

  if (isBacPhai) {
    const y = targetYear ?? 'đang xét';
    switch (id) {
      case 'ban-than':
        return v % 2 === 0
          ? p2
            ? `Theo mạch Bắc Phái Phi Tinh, cốt cách và trục Thể–Dụng khởi phát từ ${p1}, đối ứng cùng ${p2}.`
            : `Theo mạch Bắc Phái Phi Tinh, cốt cách và trục Thể–Dụng của lá số khởi phát từ ${p1}.`
          : p2
            ? `Bức tranh tự thân theo phép Phi Tứ Hóa đặt gốc tại ${p1}, phối nhịp cùng ${p2}.`
            : `Bức tranh tự thân theo phép Phi Tứ Hóa của lá số đặt gốc tại ${p1}.`;
      case 'nghe':
        return v % 2 === 0
          ? `Trên trục sự nghiệp Bắc Phái, phương thức dụng công và thu Lộc–Quyền nghề nghiệp đặt nền tại ${p1}.`
          : `Theo phép Phi Tứ Hóa, cách tạo vị thế chuyên môn và xoay chuyển công việc khởi từ ${p1}.`;
      case 'tai-dien':
        return v % 2 === 0
          ? p2
            ? `Mạch tài khí và thế giữ kho điền sản theo Bắc Phái khởi chiếu từ ${p1}, nối sang ${p2}.`
            : `Mạch tài khí và khả năng tụ giữ nguồn lực theo Bắc Phái khởi chiếu từ ${p1}.`
          : p2
            ? `Dòng vào – ra của tài sản theo phép Phi Hóa được đọc từ ${p1}, đối chiếu trực tiếp với ${p2}.`
            : `Dòng vào – ra của tài sản theo phép Phi Hóa được đọc trực tiếp từ ${p1}.`;
      case 'tinh-cam':
        return v % 2 === 0
          ? `Nhịp gắn kết đôi lứa và tương tác Ngã Cung – Tha Cung soi rõ qua ${p1}.`
          : `Chiều tương tác tình cảm và độ ăn khớp gia đạo theo mạch Phi Tứ Hóa khởi từ ${p1}.`;
      case 'theo-nam':
        return v % 2 === 0
          ? `Vận trình năm ${y} theo phép Phi Tứ Hóa lấy ${p1} làm cung Thể trung tâm để đo biên độ biến chuyển.`
          : `Bước vào năm ${y}, trục chuyển hóa Đại Vận – Lưu Niên của Bắc Phái neo thẳng tại ${p1}.`;
    }
  }

  switch (id) {
    case 'ban-than': {
      if (cluster === 'sat-pha-liem-tham') {
        return v % 2 === 0
          ? p2
            ? `Sức bật hành động và độ sắc tự thân của lá số đặt móng tại ${p1}, đồng thời mượn chiều sâu tinh thần từ ${p2}.`
            : `Sức bật hành động và độ sắc tự thân của lá số định hình trực tiếp từ ${p1}.`
          : p2
            ? `Khí chất đột phá và bản lĩnh tự lập khởi phát ngay từ ${p1}, lấy hậu phương tinh thần nơi ${p2}.`
            : `Khí chất đột phá và bản lĩnh tự lập của đương số khởi phát ngay từ ${p1}.`;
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
      if (cluster === 'cu-nhat') {
        return p2
          ? `Bản sắc phân minh giữa sắc thái hướng ngoại và chiều sâu nội tâm định hình từ ${p1}, gắn liền với ${p2}.`
          : `Bản sắc phân minh sáng – tối của lá số định hình ngay tại ${p1}.`;
      }
      return v % 2 === 0
        ? p2
          ? `Nền khí chất ôn nhuận và chiều sâu quan sát của lá số khởi từ ${p1}, nối liền sang ${p2}.`
          : `Nền khí chất ôn nhuận và chiều sâu quan sát của lá số khởi từ ${p1}.`
        : p2
          ? `Nhịp điều hòa nội tại và cách giữ trục tinh thần của đương số đặt nền tại ${p1}, liên kết chặt với ${p2}.`
          : `Nhịp điều hòa nội tại và cách giữ trục tinh thần của đương số đặt nền tại ${p1}.`;
    }
    case 'nghe': {
      if (cluster === 'sat-pha-liem-tham') {
        return v % 2 === 0
          ? `Trên đường sự nghiệp, sức va đập thực chiến và đà cải tổ thể hiện thẳng qua ${p1}.`
          : `Thế mở đường nghề nghiệp bằng hành động quyết liệt và sức xoay xở hiện rõ tại ${p1}.`;
      }
      if (cluster === 'vcd') {
        return `Đường công danh của lá số không đi theo khuôn cứng mà tùy biến theo ngoại cảnh, đặt nền trên ${p1}.`;
      }
      if (cluster === 'co-nguyet-dong-luong') {
        return v % 2 === 0
          ? `Mạch công việc đề cao năng lực phân tích, chuẩn mực và độ bền chuyên môn neo tại ${p1}.`
          : `Vị thế nghề nghiệp và sức bám trụ theo chuyên sâu được định hình rõ từ ${p1}.`;
      }
      return `Trục sự nghiệp và cách khẳng định vị thế tổ chức của lá số đặt trọng tâm vào ${p1}.`;
    }
    case 'tai-dien': {
      const variants = [
        p2
          ? `Nhịp vận hành tiền bạc và nền giữ điền sản mở ra từ ${p1}, nối mạch với ${p2}.`
          : `Nhịp vận hành tiền bạc và nền tích sản của đương số mở ra từ ${p1}.`,
        p2
          ? `Cấu trúc thu – chi và sức tích tụ tài sản hiện hình rõ tại ${p1}, đối chiếu cùng ${p2}.`
          : `Cấu trúc thu – chi và sức tích tụ tài sản hiện hình rõ tại ${p1}.`,
        p2
          ? `Độ bền tài chính và khả năng giữ gốc nhà đất định hình từ ${p1}, đặt cạnh ${p2}.`
          : `Độ bền tài chính và khả năng giữ gốc nhà đất định hình từ ${p1}.`,
        p2
          ? `Mạch tài khí và cách phân bổ vốn – điền sản khởi chiếu qua ${p1}, phối nhịp cùng ${p2}.`
          : `Mạch tài khí và cách phân bổ vốn của lá số khởi chiếu qua ${p1}.`,
      ];
      return variants[v]!;
    }
    case 'tinh-cam': {
      if (lifeStage === 'youth') {
        return cluster === 'vcd'
          ? `Đời sống tình cảm và cách chọn người đồng hành mang độ tùy biến cao, phản chiếu qua ${p1}.`
          : `Sắc thái tình cảm và tiêu chuẩn tìm người đồng hành ăn ý được định hình từ ${p1}.`;
      }
      if (lifeStage === 'mature') {
        return `Nếp gia đạo và chiều sâu gắn bó qua năm tháng phản chiếu trực tiếp qua ${p1}.`;
      }
      if (cluster === 'vcd') {
        return `Đời sống tình cảm và nhịp gắn kết gia đạo mang độ tùy biến cao, phản chiếu qua ${p1}.`;
      }
      const loveVariants = [
        `Cách giữ lửa tình cảm và chuẩn mực đồng hành dài lâu hiện rõ qua ${p1}.`,
        `Nhịp sẻ chia trong đời sống đôi lứa và nền nếp gia đạo rõ nét qua ${p1}.`,
        `Bức tranh hôn nhân và ngưỡng kỳ vọng giữa hai phía đặt trụ tại ${p1}.`,
        `Độ bền gắn kết tình cảm cùng cách hóa giải khác biệt trong gia đạo khởi từ ${p1}.`,
      ];
      return loveVariants[v]!;
    }
    case 'theo-nam': {
      const y = targetYear ?? 'đang xét';
      const annualVariants = [
        p2
          ? `Bước sang năm ${y}, trọng lực thời vận dịch chuyển qua ${p1}, giao thoa cùng ${p2}.`
          : `Bước sang năm ${y}, nhịp chuyển pha của lá số dồn lực vào ${p1}.`,
        p2
          ? `Trên trục thời vận năm ${y}, tâm điểm hành động đặt tại ${p1}, nối nhịp cùng ${p2}.`
          : `Trên trục thời vận năm ${y}, lực điều phối chính tập trung tại ${p1}.`,
        p2
          ? `Cục diện năm ${y} xoay quanh mốc nhập hạn tại ${p1}, đồng thời kích hoạt ${p2}.`
          : `Cục diện năm ${y} xoay quanh mốc nhập hạn tại ${p1}.`,
        p2
          ? `Mở khung hạn năm ${y}, cung dẫn đường nằm ở ${p1}, phối động cùng ${p2}.`
          : `Mở khung hạn năm ${y}, cung dẫn đường trực tiếp nằm ở ${p1}.`,
      ];
      return annualVariants[v]!;
    }
  }
}

function buildMixedContrastSentences(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly favLead: EvidenceMatchedRule;
  readonly fricLead: EvidenceMatchedRule;
  readonly primaryPalaceNames: readonly string[];
  readonly lifeStageOrAge?: LifeStageId | number | undefined;
}): readonly [string, string] {
  const { id, palaces, allPalaces, favLead, fricLead, primaryPalaceNames, lifeStageOrAge } = params;
  const favBorrowed = isRuleBorrowedOrAspect(favLead, primaryPalaceNames);
  const fricBorrowed = isRuleBorrowedOrAspect(fricLead, primaryPalaceNames);
  const favBody = lowerFirstVi(formatRuleNatural(favLead, favBorrowed, 0, allPalaces, lifeStageOrAge));
  const fricBody = lowerFirstVi(formatRuleNatural(fricLead, fricBorrowed, 1, allPalaces, lifeStageOrAge));

  // Preserve exact contract for synthetic unit test (palaces.length === 0)
  if (palaces.length === 0) {
    const fricJoin = /^(?:tại|trên|từ|về)\s+/i.test(fricBody)
      ? `Ở chiều ngược lại, cần tính trước lực cản: ${fricBody}`
      : `Ở chiều ngược lại, cần tính trước lực cản khi ${fricBody}`;
    return [
      trimClauseToWordBudget(`Về mặt thuận lợi, ${favBody}`, 50),
      trimClauseToWordBudget(fricJoin, 50),
    ];
  }

  // Distinct scholarly contrast frames per chapter domain — ZERO double-colons, ZERO "việc tại" / "khi tại" stubs!
  const cleanLeadBody = (s: string) => s.replace(/:\s+/g, ' — ');
  const favClean = cleanLeadBody(favBody);
  const fricClean = cleanLeadBody(fricBody);
  switch (id) {
    case 'ban-than':
      return [
        trimClauseToWordBudget(`Ở chiều nâng đỡ, ${favClean}`, 50),
        trimClauseToWordBudget(`Song sức ép nội tại cũng hiện rõ qua ${fricClean}`, 50),
      ];
    case 'nghe':
      return [
        trimClauseToWordBudget(`Đà tiến sự nghiệp mở lối rõ hơn khi ${favClean}`, 50),
        trimClauseToWordBudget(`Tuy vậy, ngưỡng dễ phát sinh ma sát cần tính trước nằm ở ${fricClean}`, 50),
      ];
    case 'tai-dien':
      return [
        trimClauseToWordBudget(`Mạch tích lũy có cửa khởi sắc khi ${favClean}`, 50),
        trimClauseToWordBudget(`Trái lại, biên độ hao tán cần giữ chừng nằm ở ${fricClean}`, 50),
      ];
    case 'tinh-cam':
      return [
        trimClauseToWordBudget(`Mạch nâng đỡ gia đạo hiển lộ rõ khi ${favClean}`, 50),
        trimClauseToWordBudget(`Bù lại, thử thách trong nhịp chung sống bộc lộ qua ${fricClean}`, 50),
      ];
    case 'theo-nam':
      return [
        trimClauseToWordBudget(`Cửa mở của năm hạn lộ diện rõ khi ${favClean}`, 50),
        trimClauseToWordBudget(`Đồng thời, áp lực trong chu kỳ này đòi hỏi lưu tâm trước ${fricClean}`, 50),
      ];
  }
}

function buildLeadParagraph(params: {
  readonly id: CoreChapterDomain;
  readonly packet: ReadingEvidencePacket;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly primaryPalaceNames: readonly string[];
  readonly tuviRules: readonly EvidenceMatchedRule[];
  readonly baziBlock: ChapterBaziBlockV2 | undefined;
  readonly silo: ReadingSiloId;
  readonly targetYear?: number | undefined;
  readonly lifeStage: LifeStageId;
  readonly nominalAge?: number | undefined;
  readonly chapterLedger: ClauseLedger;
  readonly spine?: ChartNarrativeSpineV2 | undefined;
  readonly siloRules?: readonly SiloMatchedRuleInput[] | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
}): { readonly leadParagraphVi: string } {
  const {
    id,
    palaces,
    allPalaces,
    primaryPalaceNames,
    tuviRules,
    baziBlock,
    silo,
    targetYear,
    lifeStage,
    nominalAge,
    chapterLedger,
    spine,
    siloRules = [],
    bacPhaiContext,
  } = params;
  const stageOrAge = nominalAge ?? lifeStage;
  const primary = palaces[0];
  const cluster = classifyStarCluster(primary);
  const opening = getChapterLeadOpening(id, palaces, cluster, lifeStage, targetYear, silo);

  const usableRules = tuviRules.filter((r) => {
    const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
    const cleaned = cleanRuleMeaning(r, allPalaces, borrowed, stageOrAge);
    return Boolean(cleaned) && !isBareLeadInStub(cleaned);
  });
  // Ch 6 Star Priority Hierarchy: NEVER headline-promote minor Bác Sĩ ring stars like `Tướng Quân`
  // in `theo-nam` lead ahead of Major Stars, `Song Kỵ`, `Hóa Kỵ`, or `Kình Dương`/Lục Sát!
  const leadCandidateRules =
    id === 'theo-nam'
      ? usableRules.filter((r) => !isMinorBacSiHeadlineRule(r) && !isTuongQuanAnnualRule(r))
      : usableRules;
  const effectiveLeadRules =
    id === 'theo-nam'
      ? leadCandidateRules
      : leadCandidateRules.length > 0
        ? leadCandidateRules
        : usableRules;
  const favorable = effectiveLeadRules.filter((r) => r.direction === 'steady');
  const friction = effectiveLeadRules.filter((r) => r.direction === 'friction');
  const neutral = effectiveLeadRules.filter((r) => r.direction === 'undetermined');

  const bvVariant = (primary?.branchIndex ?? 0) % 3;
  const baziVerdictLine = (() => {
    if (!baziBlock) return '';
    if (silo === 'bac-phai-phi-tinh') {
      if (baziBlock.verdict === 'cung_huong') {
        const bpSame: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
          'ban-than': [
            'Đối chiếu cùng Bát Tự, trục Phi Tứ Hóa bản mệnh và Tứ Trụ đồng quy theo nhịp Cùng hướng.',
            'Song hành với Tứ Trụ, hệ Bắc Phái ghi nhận tín hiệu Cùng hướng củng cố nền tự thân.',
            'Khi đặt mạch Thể–Dụng cạnh Tứ Trụ, hai hệ gặp nhau ở thế Cùng hướng rõ rệt.',
          ],
          nghe: [
            'Soi mạch Quan Lộc Bắc Phái cạnh nguyệt lệnh Bát Tự, hai hệ cùng chỉ nhịp Cùng hướng.',
            'Đặt cạnh Tứ Trụ sự nghiệp, chiều Phi Hóa nghề nghiệp cho tín hiệu Cùng hướng ổn định.',
            'Tín hiệu Quan–Ấn Bát Tự và trục Quan Lộc Phi Tinh đứng chung chiều Cùng hướng.',
          ],
          'tai-dien': [
            'Mạch Phi Lộc–Kỵ Tài–Điền và Tài tinh Bát Tự cùng gặp nhau ở nhịp Cùng hướng.',
            'Đối chiếu sang Tứ Trụ tài chính xác nhận thế Cùng hướng cho nền tích lũy.',
            'Cấu trúc Ngã Cung Tài–Điền đồng điệu Cùng hướng với Tài tinh bên Tứ Trụ.',
          ],
          'tinh-cam': [
            'Đặt Phu Thê Bắc Phái bên chi ngày Tứ Trụ cho thấy nhịp Cùng hướng trong gắn kết.',
            'Chiều tương tác Tha Cung Phu Thê và cung phối ngẫu Bát Tự gặp nhau ở thế Cùng hướng.',
            'Hai hệ thống Bắc Phái và Bát Tự cùng ghi nhận nhịp Cùng hướng cho gia đạo.',
          ],
          'theo-nam': [
            `Trên trục năm ${targetYear ?? 'nay'}, Phi Tứ Hóa Đại Vận và Lưu Niên Bát Tự đồng quy Cùng hướng.`,
            `Soi chéo Đại Vận Bắc Phái với Tứ Trụ năm ${targetYear ?? 'nay'} ghi nhận nhịp Cùng hướng.`,
            `Mạch Phi Hóa lưu niên và Tứ Trụ đang vận hành Cùng hướng trong chu kỳ năm nay.`,
          ],
        };
        return bpSame[id][bvVariant]!;
      }
      if (baziBlock.verdict === 'khac_huong') {
        const bpDiff: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
          'ban-than': [
            'Soi mạch Thể–Dụng Bắc Phái cạnh Bát Tự xuất hiện độ lệch Khác hướng, cần giữ song song hai lớp đọc.',
            'Đặt Phi Tứ Hóa bản mệnh bên Tứ Trụ ghi nhận thế Khác hướng để cân đủ mặt thuận và lực cản.',
            'Giữa hệ Bắc Phái và Bát Tự có tín hiệu Khác hướng ở gốc bản mệnh, tránh quy về một chiều.',
          ],
          nghe: [
            'Mạch Quan Lộc Phi Tinh và nguyệt lệnh Bát Tự đang lệch nhịp Khác hướng trên đường nghề.',
            'Đặt Phi Hóa sự nghiệp cạnh Tứ Trụ lộ tín hiệu Khác hướng, nhắc giữ chuẩn kiểm chứng hai chiều.',
            'Cung Quan Lộc Bắc Phái và Bát Tự đứng thế Khác hướng — cần phân tách rõ đà tiến và điểm giữ.',
          ],
          'tai-dien': [
            'Mạch Tài–Điền Bắc Phái và Tài tinh Tứ Trụ mang độ lệch Khác hướng, nên giữ tách bạch hai lớp.',
            'Giữa Phi Lộc–Kỵ Tài Bạch với Bát Tự hiện thế Khác hướng, nhắc khóa chặt biên an toàn vốn.',
            'Đối chiếu dòng tiền Bắc Phái và Tứ Trụ ghi nhận tín hiệu Khác hướng đáng lưu tâm.',
          ],
          'tinh-cam': [
            'Tương tác Phu Thê Bắc Phái và chi ngày Tứ Trụ đứng nhịp Khác hướng, nhắc giữ đối thoại chừng mực.',
            'Trên mảng gia đạo, mạch Phi Hóa và Bát Tự cho tín hiệu Khác hướng nên soi riêng từng lớp.',
            'Cung Phu Thê Bắc Phái lệch chiều Khác hướng với cung phối ngẫu Tứ Trụ, đòi hỏi tinh tế khi ứng xử.',
          ],
          'theo-nam': [
            `Mạch Phi Tứ Hóa và Lưu Niên Bát Tự năm ${targetYear ?? 'nay'} đứng thế Khác hướng, cần cân nhịp tiến – thủ.`,
            `Soi vận năm ${targetYear ?? 'nay'} giữa Bắc Phái và Tứ Trụ thấy độ lệch Khác hướng, nên chia chặng xử lý gọn.`,
            `Đại Vận Bắc Phái và Lưu Niên Tứ Trụ đang ở nhịp Khác hướng — phần dưới tách rõ từng chiều tác động.`,
          ],
        };
        return bpDiff[id][bvVariant]!;
      }
      const bpNeutral: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
        'ban-than': [
          'Khối Bát Tự đi kèm bổ sung góc nhìn Nhật chủ độc lập bên cạnh trục Bắc Phái.',
          'Bên dưới là lớp đối chiếu Nhật chủ và ngũ hành Tứ Trụ tách biệt với mạch Phi Hóa.',
          'Phần Tứ Trụ đi kèm giúp soi thêm cân bằng khí hậu bên ngoài hệ 18 sao Bắc Phái.',
        ],
        nghe: [
          'Khối Bát Tự bên dưới bổ sung thước đo nguyệt lệnh độc lập cho hướng nghề nghiệp.',
          'Tách khỏi hệ 18 sao, phần Tứ Trụ đối chiếu thêm trục Quan–Ấn nơi trụ tháng.',
          'Mục Bát Tự đi kèm soi riêng khí lực trụ tháng để tham chiếu thêm cho đường công danh.',
        ],
        'tai-dien': [
          'Phần Tứ Trụ bên dưới đối chiếu độc lập sức gánh Tài tinh bên ngoài mạch Phi Hóa.',
          'Đặt cạnh cung Tài–Điền Bắc Phái là thước đo Tài tinh tách biệt từ hệ Bát Tự.',
          'Khối Bát Tự đi kèm soi thêm khả năng tụ giữ tài khí theo trụ tháng.',
        ],
        'tinh-cam': [
          lifeStage === 'youth'
            ? 'Khối Bát Tự đi kèm soi riêng chi ngày nhằm bổ sung góc nhìn tương hợp tình cảm.'
            : 'Phần Tứ Trụ bên dưới đối chiếu riêng chi ngày để làm rõ thêm nhịp phối ngẫu.',
          'Bên dưới là lớp phân tích chi ngày Bát Tự tách biệt khỏi hệ Phi Tứ Hóa.',
          'Mục Tứ Trụ bổ sung thêm góc nhìn hợp – xung nơi cung phối ngẫu cho bức tranh tình cảm.',
        ],
        'theo-nam': [
          `Khối Tứ Trụ bên dưới soi riêng Đại Vận và Lưu Niên ${targetYear ?? ''} độc lập với mạch Phi Tinh.`,
          `Song song với Bắc Phái, Bát Tự kiểm chứng thêm khí lưu niên ${targetYear ?? ''} trên trục 10 năm.`,
          `Phần đối chiếu Bát Tự bổ sung mốc thời vận Tứ Trụ cho năm ${targetYear ?? 'đang xét'}.`,
        ],
      };
      return bpNeutral[id][bvVariant]!;
    }
    if (baziBlock.verdict === 'cung_huong') {
      const lines: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
        'ban-than': [
          'Đặt song song với Bát Tự, trục bản mệnh và Tứ Trụ cùng chỉ về nhịp Cùng hướng.',
          'Soi chéo sang Tứ Trụ, hai hệ thống gặp nhau ở tín hiệu Cùng hướng cho nền bản mệnh.',
          'Kết quả đối chiếu độc lập với Bát Tự ghi nhận nhịp Cùng hướng trên trục cốt cách.',
        ],
        nghe: [
          'Đối chiếu độc lập với nguyệt lệnh Bát Tự cho thấy đường nghề hai hệ Cùng hướng.',
          'Bát Tự sự nghiệp bên dưới xác nhận tín hiệu Cùng hướng, củng cố độ chắc cho lựa chọn công việc.',
          'Cả cung Quan Lộc lẫn trục Quan–Ấn trong Tứ Trụ đang gặp nhau ở thế Cùng hướng.',
        ],
        'tai-dien': [
          'Cả trục Tài–Điền lẫn Tài tinh bên Bát Tự đều gặp nhau ở nhịp Cùng hướng.',
          'Đối chiếu sang Tứ Trụ ghi nhận thế Cùng hướng, tăng độ nhất quán khi nhìn dòng tiền.',
          'Hệ Bát Tự bên dưới đồng thanh Cùng hướng với cấu trúc tích sản trên lá số.',
        ],
        'tinh-cam': [
          'Soi cùng chi ngày bên Bát Tự, hai hệ thống độc lập gặp nhau ở nhịp Cùng hướng.',
          'Đối chiếu cung phối ngẫu Tứ Trụ cho tín hiệu Cùng hướng với bố cục cung Phu Thê.',
          'Tín hiệu gia đạo giữa Tử Vi và Bát Tự đứng chung nhịp Cùng hướng.',
        ],
        'theo-nam': [
          `Nhịp hạn năm ${targetYear ?? 'nay'} trên Tử Vi và Lưu Niên Bát Tự đi Cùng hướng.`,
          `Đối chiếu độc lập với Tứ Trụ xác nhận vận năm ${targetYear ?? 'nay'} ở thế Cùng hướng.`,
          `Cả Đại Hạn Tử Vi lẫn lưu niên Bát Tự cùng hướng về một nhịp vận hành nhất quán.`,
        ],
      };
      return lines[id][bvVariant]!;
    }
    if (baziBlock.verdict === 'khac_huong') {
      const lines: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
        'ban-than': [
          'Đặt cạnh Bát Tự độc lập, hai hệ cho tín hiệu Khác hướng về nền bản mệnh nên cần đọc tách bạch cả hai lớp.',
          'Soi chéo sang Tứ Trụ ghi nhận độ lệch Khác hướng, nhắc nhìn đủ cả lực nâng lẫn điểm áp lực nền.',
          'Bản mệnh Tử Vi và Tứ Trụ hiện mang tín hiệu Khác hướng — cần đặt song song thay vì quy về một chiều.',
        ],
        nghe: [
          'Soi sang Bát Tự sự nghiệp xuất hiện tín hiệu Khác hướng — nhắc cân cả điểm sáng lẫn áp lực nền.',
          'Cung Quan Lộc và nguyệt lệnh Bát Tự đứng ở nhịp Khác hướng, cần giữ hai mốc đối chiếu độc lập.',
          'Đối chiếu công việc giữa hai hệ cho thấy độ lệch Khác hướng đáng lưu tâm.',
        ],
        'tai-dien': [
          'Giữa trục Tài–Điền Tử Vi và Tài tinh Bát Tự có độ lệch Khác hướng, nên đọc song song cả hai hệ.',
          'Tài Bạch và Tứ Trụ hiện mang tín hiệu Khác hướng — vừa có cơ hội vừa có áp lực cần khóa rủi ro.',
          'Đối chiếu tài chính ghi nhận thế Khác hướng giữa hai hệ, giúp tránh đánh giá một chiều.',
        ],
        'tinh-cam': [
          'Đối chiếu Phu Thê với chi ngày Bát Tự ghi nhận nhịp Khác hướng, cần giữ sự tinh tế khi nhìn gia đạo.',
          'Hai hệ thống cho tín hiệu Khác hướng trên mảng tình cảm, nên soi riêng từng lớp tác động.',
          'Cung Phu Thê và cung phối ngẫu Tứ Trụ lệch chiều Khác hướng, nhắc nhìn đa diện hơn.',
        ],
        'theo-nam': [
          `Giữa vận hạn Tử Vi và Lưu Niên Bát Tự năm ${targetYear ?? 'nay'} có độ lệch Khác hướng, cần giữ nguyên cả hai lớp tham chiếu.`,
          `Bức tranh năm ${targetYear ?? 'nay'} mang tín hiệu Khác hướng giữa Tử Vi và Tứ Trụ, đòi hỏi cân kỹ giữa đà tiến và phòng thủ.`,
          `Tử Vi và Lưu Niên Bát Tự đứng ở nhịp Khác hướng — phần đối chiếu bên dưới tách rõ từng chiều lực.`,
        ],
      };
      return lines[id][bvVariant]!;
    }
    const neutralLines: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': [
        'Mục Bát Tự bên dưới mở thêm góc nhìn Nhật chủ và cân bằng ngũ hành độc lập.',
        'Đặt cạnh đó, phần Tứ Trụ bổ sung thước đo Nhật chủ cùng khí hậu mùa sinh.',
        'Phần đối chiếu Tứ Trụ đi kèm giúp kiểm chứng thêm độ vượng – nhược của Nhật chủ.',
      ],
      nghe: [
        'Phần Bát Tự bên dưới soi thêm nguyệt lệnh và trục Quan–Ấn cho đường nghề.',
        'Song song đó, Tứ Trụ bổ sung góc nhìn độc lập từ đề cương trụ tháng về nhịp công việc.',
        'Mục Tứ Trụ đi kèm cung cấp thêm căn cứ nguyệt lệnh để cân chỉnh hướng sự nghiệp.',
      ],
      'tai-dien': [
        'Mục Bát Tự đi kèm đối chiếu riêng sức gánh Tài tinh và nhịp tích lũy của Tứ Trụ.',
        'Bên dưới, hệ Tứ Trụ bổ sung thước đo độc lập về khả năng giữ Tài theo trụ tháng.',
        'Đặt cạnh cấu trúc cung Tài–Điền là góc nhìn Tài tinh tách biệt từ Bát Tự.',
      ],
      'tinh-cam': [
        lifeStage === 'youth'
          ? 'Phần Bát Tự bên dưới soi riêng chi ngày để bổ sung góc nhìn về độ hợp nhịp tình cảm.'
          : 'Mục Bát Tự đi kèm đối chiếu riêng chi ngày nhằm làm rõ thêm nhịp phối ngẫu.',
        'Đặt cạnh cung Phu Thê là lớp phân tích chi ngày độc lập từ hệ Tứ Trụ.',
        'Phần Tứ Trụ bên dưới kiểm chứng thêm các tương tác hợp – xung nơi cung phối ngẫu.',
      ],
      'theo-nam': [
        `Phần Bát Tự bên dưới soi riêng Đại Vận và Lưu Niên ${targetYear ?? ''} theo hệ Tứ Trụ.`,
        `Song song với hạn Tử Vi, Tứ Trụ kiểm chứng thêm khí lưu niên ${targetYear ?? ''} và đại vận 10 năm.`,
        `Mục đối chiếu Bát Tự bổ sung trục thời vận độc lập cho năm ${targetYear ?? 'đang xét'}.`,
      ],
    };
    return neutralLines[id][bvVariant]!;
  })();

  const markUsed = (r: EvidenceMatchedRule) => {
    const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
    chapterLedger.emittedRuleIds.add(r.ruleId);
    chapterLedger.emittedFingerprints.add(
      fingerprintText(cleanRuleMeaning(r, allPalaces, borrowed, stageOrAge)),
    );
  };

  if (effectiveLeadRules.length > 0) {
    if (favorable.length > 0 && friction.length > 0) {
      const favLead = favorable[0]!;
      const fricLead = friction[0]!;
      markUsed(favLead);
      markUsed(fricLead);
      const [favSentence, fricSentence] = buildMixedContrastSentences({
        id,
        palaces,
        allPalaces,
        favLead,
        fricLead,
        primaryPalaceNames,
        lifeStageOrAge: stageOrAge,
      });
      const openingHasVcd = /Vô Chính Diệu|mượn chiếu|đối cung xung chiếu/i.test(opening);
      const openingPart = openingHasVcd
        ? ensureSentence(opening)
        : trimClauseToWordBudget(opening, 34);
      const parts = [openingPart, favSentence, fricSentence];
      const used = parts.reduce((acc, s) => acc + countWordsVi(s), 0);
      const baseCapLeadFav = id === 'ban-than' || id === 'theo-nam' ? 54 : 72;
      const capLeadFav = openingHasVcd ? Math.max(baseCapLeadFav, countWordsVi(openingPart)) : baseCapLeadFav;
      if (baziVerdictLine && used + countWordsVi(baziVerdictLine) <= capLeadFav) {
        parts.push(baziVerdictLine);
      }
      return { leadParagraphVi: trimSentenceListToWordBudget(parts, capLeadFav) };
    }

    const sentences: string[] = [opening];
    if (favorable.length > 0) {
      const picked = [...favorable.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        markUsed(r);
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleNatural(r, borrowed, idx, allPalaces, stageOrAge);
        if (!clause) return;
        const cleanClause = lowerFirstVi(clause).replace(/:\s+/g, ' — ');
        sentences.push(
          idx === 0
            ? `Sắc thái chủ đạo nghiêng về chiều nâng đỡ khi ${cleanClause}`
            : `Bổ trợ thêm cho thế cung, ${cleanClause}`,
        );
      });
    } else if (friction.length > 0) {
      const picked = [...friction.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        markUsed(r);
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleNatural(r, borrowed, idx, allPalaces, stageOrAge);
        if (!clause) return;
        const cleanClause = lowerFirstVi(clause).replace(/:\s+/g, ' — ');
        sentences.push(
          idx === 0
            ? `Điểm cần lưu tâm trên trục này hiện rõ khi ${cleanClause}`
            : `Đi kèm theo đó, ${cleanClause}`,
        );
      });
    } else {
      const picked = neutral.slice(0, 2);
      picked.forEach((r, idx) => {
        markUsed(r);
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleNatural(r, borrowed, idx, allPalaces, stageOrAge);
        if (!clause) return;
        sentences.push(idx === 0 ? clause : `Mở rộng thêm trên trục này, ${lowerFirstVi(clause)}`);
      });
    }
    if (baziVerdictLine && id !== 'ban-than' && id !== 'theo-nam') sentences.push(baziVerdictLine);
    const vcdOpeningFloor = /Vô Chính Diệu|mượn chiếu/i.test(opening) ? countWordsVi(opening) : 0;
    return {
      leadParagraphVi: trimSentenceListToWordBudget(
        sentences,
        Math.max(id === 'ban-than' || id === 'theo-nam' ? 50 : 66, vcdOpeningFloor),
      ),
    };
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
    const siloFormatOpts = { allPalaces, bacPhaiContext, spine };
    // Ch6 Anti-Clone Guard: NEVER paste static Ch1–Ch4 natal KB rules (e.g. static Phu Thê star or static natal Phi-Hóa)
    // into Ch6 (`theo-nam`) Lead — keep ONLY dynamic Đại Vận / Lưu Niên rules, or synthesize dynamic activation!
    const filteredSiloRules =
      id === 'theo-nam' ? siloRules.filter(isDynamicTimingSiloRule) : siloRules;
    const usableSiloRules = filteredSiloRules.filter((r) =>
      Boolean(formatSiloRuleSentence(r, stageOrAge, siloFormatOpts)),
    );
    if (usableSiloRules.length > 0) {
      // Keep Lead opening concise enough that at least 1–2 school rules ALWAYS survive the word budget!
      const compactOpening =
        countWordsVi(opening) > 48 && primary
          ? ensureSentence(
              `Trọng tâm mảng này mở ra từ ${describePalaceFactualHeader(primary, silo)}`,
            )
          : opening;
      const sentences: string[] = [compactOpening];
      const lncRule =
        id === 'ban-than' && silo === 'bac-phai-phi-tinh'
          ? usableSiloRules.find((r) => r.ruleId === 'BP-PHI-LNC')
          : undefined;
      const nonLncRules = lncRule
        ? usableSiloRules.filter((r) => r.ruleId !== lncRule.ruleId)
        : usableSiloRules;
      const catRule = nonLncRules.find((r) => r.polarity === 'CAT');
      const hungRule = nonLncRules.find((r) => r.polarity === 'HUNG');
      const picked: SiloMatchedRuleInput[] = lncRule
        ? [lncRule, ...(nonLncRules.slice(0, 1))]
        : catRule && hungRule
          ? [catRule, hungRule]
          : usableSiloRules.slice(0, 2);

      const leadBudget = silo === 'bac-phai-phi-tinh' ? (id === 'tinh-cam' ? 78 : id === 'nghe' ? 68 : 54) : (id === 'ban-than' || id === 'theo-nam' ? 60 : 76);
      let usedWords = countWordsVi(compactOpening);
      for (const r of picked) {
        const sent = formatSiloRuleSentence(r, stageOrAge, siloFormatOpts);
        if (!sent) continue;
        if (silo === 'bac-phai-phi-tinh' && hasAlreadyEmittedTuHoa(sent, chapterLedger)) continue;
        const trimmed = trimClauseToWordBudget(
          sent,
          r.ruleId === 'BP-PHI-LNC' ? 28 : (silo === 'bac-phai-phi-tinh' ? 22 : 28),
        );
        const w = countWordsVi(trimmed);
        // Only mark emitted if the sentence ACTUALLY fits inside the Lead budget (closes Ch3 DQ5 silent omission!)
        if (usedWords + w <= leadBudget || sentences.length === 1) {
          chapterLedger.emittedRuleIds.add(r.ruleId);
          chapterLedger.emittedFingerprints.add(fingerprintText(sent));
          if (silo === 'bac-phai-phi-tinh') recordEmittedTuHoaKeys(sent, chapterLedger);
          sentences.push(trimmed);
          usedWords += w;
        }
      }
      if (baziVerdictLine && usedWords + countWordsVi(baziVerdictLine) <= leadBudget + 4) {
        sentences.push(baziVerdictLine);
      }
      return { leadParagraphVi: trimSentenceListToWordBudget(sentences, leadBudget + 4) };
    }
    if (id === 'theo-nam' && spine) {
      const dynLine = describeDynamicAnnualActivationVi(silo, spine, targetYear, bacPhaiContext);
      const sentences = [opening, dynLine].filter(Boolean);
      return { leadParagraphVi: trimSentenceListToWordBudget(sentences, 54) };
    }
    const bacPhaiLine =
      silo === 'bac-phai-phi-tinh'
        ? describeBacPhaiChapterPhiTinhSummary(id, palaces, bacPhaiContext, allPalaces, spine, chapterLedger)
        : undefined;
    const siloLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
    const sentences = [
      opening,
      bacPhaiLine ?? starTraitLine,
      bacPhaiLine
        ? ''
        : `Trong hệ phái ${siloLabel}, bố cục sao và Tứ Hóa được luận theo chuẩn an sao nội tại của hệ phái, tách biệt khỏi hệ Nam Phái.`,
      baziVerdictLine,
    ].filter(Boolean);
    return { leadParagraphVi: trimSentenceListToWordBudget(sentences, silo === 'bac-phai-phi-tinh' ? (id === 'tinh-cam' ? 80 : 54) : 94) };
  }

  // Nam Phái with 0 single-line rules (e.g. VCD or Tuần–Triệt moderated palace): ZERO robotic abstention & ZERO Core echo!
  const pacingHint = (() => {
    if (primary && (primary.tuanTrung || primary.trietLo)) {
      const mark = palaceMarkLabel(primary);
      if (lifeStage === 'mature') {
        if (primary.trietLo) {
          return `Dấu ấn ${mark} tại ${primary.palaceName} đã qua độ cắt gắt thời trẻ, chuyển sang nhịp vận hành chững chạc và tỉnh táo hơn ở tuổi hiện tại.`;
        }
        return `Dấu ấn ${mark} tại ${primary.palaceName} tiếp tục giữ nhịp tiết chế trầm ổn xuyên suốt, giúp sắc thái cung chín chắn và bền tay ở tuổi hiện tại.`;
      }
      if (lifeStage === 'youth') {
        return `Có ${mark} đứng tại ${primary.palaceName} (${primary.branchVi}), mạch này ở chặng tuổi trẻ thiên về rèn nền và điều chỉnh dần thay vì vội chốt sớm.`;
      }
      return `Với ${mark} án ngữ ngay tại ${primary.palaceName} (${primary.branchVi}), sắc thái cung vận động theo hai pha trước – sau rõ rệt chứ không đứng yên một chiều.`;
    }
    return primary
      ? `Tại ${primary.palaceName} (${primary.branchVi}), sắc thái thực tế hình thành từ sự kết hợp giữa độ sáng chính tinh và lực hội chiếu trên tam phương.`
      : 'Cấu trúc cung này cần đọc tổng hòa từ thế chính tinh, độ sáng miếu–hãm và lực cát–sát trên toàn trục tam phương.';
  })();
  const sentences = [
    opening,
    starTraitLine,
    pacingHint,
    baziVerdictLine,
  ].filter(Boolean);
  const vcdFallbackFloor = /Vô Chính Diệu|mượn chiếu/i.test(opening) ? countWordsVi(opening) : 0;
  return {
    leadParagraphVi: trimSentenceListToWordBudget(
      sentences,
      Math.max(id === 'ban-than' || id === 'theo-nam' ? 54 : 78, vcdFallbackFloor),
    ),
  };
}

// ---------------------------------------------------------------------------
// Layer 2: Section 1 — Core Palace, VCD, Tuần–Triệt, Mệnh–Thân & Mệnh–Cục (~125–155w)
// ---------------------------------------------------------------------------

function getCoreHeading(
  id: CoreChapterDomain,
  targetYear?: number,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  switch (id) {
    case 'ban-than':
      return isBacPhai
        ? 'Cấu trúc cung Mệnh – Thân & Mạch Lai Nhân Cung'
        : 'Cách cục Mệnh – Thân – Phúc Đức & Nền bản mệnh';
    case 'nghe':
      return isBacPhai
        ? 'Trục Quan Lộc & Mạch Phi Tứ Hóa sự nghiệp'
        : 'Cách cục chính cung Quan Lộc & Trục sự nghiệp';
    case 'tai-dien':
      return isBacPhai
        ? 'Cấu trúc Tài Bạch – Điền Trạch & Dòng nhập – xuất kho'
        : 'Nền cung Tài Bạch – Điền Trạch & Cấu trúc tích lũy';
    case 'tinh-cam':
      return isBacPhai
        ? 'Cấu trúc cung Phu Thê & Chiều Phi Tứ Hóa gia đạo'
        : 'Cấu trúc cung Phu Thê & Nền phối ngẫu';
    case 'theo-nam':
      return isBacPhai
        ? `Cục diện Đại Vận hiện hành & Trọng tâm năm ${targetYear ?? ''}`.trim()
        : `Cục diện Đại Hạn hiện hành & Trọng tâm năm ${targetYear ?? ''}`.trim();
  }
}

function getInteractionsHeading(
  id: CoreChapterDomain,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  switch (id) {
    case 'ban-than':
      return isBacPhai
        ? 'Mạch Phi Tứ Hóa 18 tinh hệ, Sinh Niên & Tự Hóa'
        : 'Hội chiếu Tam Phương Tứ Chính, Phụ tinh & Tứ Hóa';
    case 'nghe':
      return isBacPhai
        ? 'Mạch Phi Tứ Hóa Quan Lộc, Tự Hóa & Chiều lưu thông'
        : 'Hội chiếu Tam Phương Quan Lộc, Phụ tinh & Tứ Hóa';
    case 'tai-dien':
      return isBacPhai
        ? 'Mạch Phi Lộc – Kỵ Tài – Điền & Điều kiện đổi chiều'
        : 'Hội chiếu Tam Phương Tài – Điền & Điều kiện đổi chiều';
    case 'tinh-cam':
      return isBacPhai
        ? 'Mạch Phi Tứ Hóa Phu Thê, Điểm tụ lực & Chỗ ma sát'
        : 'Hội chiếu Tam Phương Phu Thê, Lực nâng đỡ & Điểm ma sát';
    case 'theo-nam':
      return isBacPhai
        ? 'Phi Tứ Hóa Đại Vận – Lưu Niên & Điểm kích hoạt trong năm'
        : 'Hội chiếu cung nhập hạn, Tứ Hóa đa tầng & Tín hiệu chuyển biến';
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

function getEarlierChapterRefForPalace(palaceName: string): string | undefined {
  // Only map the 4 primary-anchored palaces whose Tam Phương was actually rendered in Ch 1–4
  // (never secondary palaces like Phúc Đức / Điền Trạch, whose own Tam Phương wasn't analyzed!).
  switch (palaceName) {
    case 'Mệnh':
      return 'chương 1 (Bản thân)';
    case 'Quan Lộc':
      return 'chương 2 (Nghề nghiệp)';
    case 'Tài Bạch':
      return 'chương 3 (Tài chính & Nhà cửa)';
    case 'Phu Thê':
      return 'chương 4 (Tình cảm & Gia đạo)';
    default:
      return undefined;
  }
}

/**
 * Surfaces authentic *Tử Vi Đẩu Số Toàn Thư* Quyển 1 / Định Tạp Cục / Phú Cổ
 * Cách Cục deterministically from `allPalaces` when `silo === 'toan-thu'`
 * (zero hallucination: verified strictly against actual seated/triad stars).
 */
function formatToanThuMatchedPatternSentence(
  pattern: ToanThuMatchedPattern,
  allPalaces?: readonly TopicPalaceInput[],
): string {
  const isFu = pattern.kind === 'key_verse';
  const cit = isFu
    ? pattern.classicalSourceVi.includes('Thái Vi Phú')
      ? 'Theo Thái Vi Phú trong Toàn Thư'
      : 'Theo Cốt Tủy Phú trong Toàn Thư'
    : /Nhật Nguyệt|Tử Phủ|Phủ Tướng|Cơ Nguyệt/i.test(pattern.nameVi)
      ? 'Theo Thái Vi Phú và Quyển 1 Toàn Thư'
      : 'Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư';
  const palaceScope =
    pattern.matchedPalaces.length > 0 ? ` tại ${pattern.matchedPalaces.slice(0, 2).join(' – ')}` : '';
  const rawBody = pattern.modernInterpretationVi.replace(/[.!?]+$/, '').trim();
  const body = rawBody ? lowerFirstVi(rawBody) : '';
  const gradeTag = pattern.gradeLabelVi ? ` (${pattern.gradeLabelVi})` : '';
  const shortVerse = pattern.hanViet?.trim().replace(/[.!?]+$/, '');
  const verseTag =
    shortVerse && shortVerse.split(/\s+/).length <= 13
      ? ` (phú cổ: “${shortVerse}”)`
      : '';
  let nhatNguyetTag = '';
  if ((pattern.id === 'TT-DQ-14' || /Nhật Nguyệt/i.test(pattern.nameVi)) && allPalaces) {
    const nnPal = allPalaces.find(
      (p) =>
        (p.branchVi === 'Sửu' || p.branchVi === 'Mùi') &&
        p.majorStars.some((s) => s.name === 'Thái Dương') &&
        p.majorStars.some((s) => s.name === 'Thái Âm'),
    );
    if (nnPal && !/Nhật Nguyệt đồng cung/i.test(`${pattern.nameVi} ${body}`)) {
      nhatNguyetTag = ` (Nhật Nguyệt đồng cung tại ${nnPal.branchVi})`;
    }
  }
  const shortBody = body.split(/[;—]/)[0]!.trim();
  const raw = `${cit}, cách cục ${pattern.nameVi}${palaceScope}${nhatNguyetTag}${gradeTag}${verseTag} cho thấy ${shortBody}.`;
  return localizeRawBrightnessInProse(sanitizeConsumerProse(raw), 'toan-thu');
}

function detectToanThuCachCuc(
  id: CoreChapterDomain,
  primary: TopicPalaceInput | undefined,
  allPalaces: readonly TopicPalaceInput[],
  options?: {
    readonly activeDaiHanBranch?: number | null | undefined;
    readonly lunarYearStemVi?: string | null | undefined;
  },
): string | undefined {
  if (!primary || allPalaces.length < 12) return undefined;

  // Prefer the 35 verified Quyển 1 + 4 Định Tạp Cục + 14 Key Verses detector
  const q1Report = evaluateToanThuQ1Patterns(allPalaces, {
    activeDaiHanBranch: options?.activeDaiHanBranch ?? null,
    lunarYearStemVi: options?.lunarYearStemVi ?? null,
  });
  const chapterHits = selectToanThuPatternsForChapter(id, q1Report);
  if (chapterHits.length > 0) {
    const primaryHit =
      chapterHits.find((p) => p.kind === 'dinh_tap') ??
      chapterHits.find((p) => p.kind === 'natal_pattern') ??
      chapterHits[0]!;
    return formatToanThuMatchedPatternSentence(primaryHit, allPalaces);
  }

  const namesOf = (p: TopicPalaceInput) => new Set(p.majorStars.map((s) => s.name));
  const allStarNamesOf = (p: TopicPalaceInput) =>
    new Set([...p.majorStars, ...p.minorStars].map((s) => s.name));
  const pNames = namesOf(primary);
  const br = primary.branchVi;

  // 1. Nhật Nguyệt đồng cung Sửu / Mùi
  if (pNames.has('Thái Dương') && pNames.has('Thái Âm') && (br === 'Sửu' || br === 'Mùi')) {
    const sun = primary.majorStars.find((s) => s.name === 'Thái Dương');
    const moon = primary.majorStars.find((s) => s.name === 'Thái Âm');
    const sunBr = localizeBrightnessVi(sun?.brightness, 'toan-thu');
    const hasKy = primary.majorStars.some((s) => s.sihuaTransform === 'Hóa Kỵ');
    const tone =
      br === 'Sửu' || sunBr === 'Bất đắc địa' || sunBr === 'Hãm' || hasKy
        ? 'vì Nhật tại Sửu còn ẩn sáng nên thế cách thiên về nội liễm, cần trải qua rèn giũa trước khi bộc lộ rõ tầm đảm đương'
        : 'tạo sự giao thoa sáng – trầm rõ nét, vừa có tầm bao quát vừa giữ độ sâu quan sát';
    return `Theo Thái Vi Phú trong Toàn Thư (“Nhật Nguyệt đồng cung, quan cư hầu bá”), thế sao tại ${primary.palaceName} (${br}) hợp thành cách Nhật Nguyệt đồng cung (${br}), ${tone}${moon?.sihuaTransform ? `, lại có ${moon.name} ${moon.sihuaTransform} tạo điểm nhấn trực diện` : ''}.`;
  }

  // 2. Cơ Cự đồng cung Mão / Dậu
  if (pNames.has('Thiên Cơ') && pNames.has('Cự Môn') && (br === 'Mão' || br === 'Dậu')) {
    return `Theo Cốt Tủy Phú trong Toàn Thư (“Cơ Cự đồng cung, vị chí công khanh”), ${primary.palaceName} (${br}) hội cách Cơ Cự đồng cung tại ${br}, chủ tư duy phân tích sắc bén, luận lý minh bạch và trưởng thành vững vàng qua thực nghiệm.`;
  }

  // 3. Tử Tướng đồng cung Thìn / Tuất
  if (pNames.has('Tử Vi') && pNames.has('Thiên Tướng') && (br === 'Thìn' || br === 'Tuất')) {
    return `Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư, cách Tử Tướng đồng cung tại ${primary.palaceName} (${br}) kết hợp thế chủ tọa của Tử Vi với đức phụ tá công minh của Thiên Tướng, tạo nền nếp vững và uy tín bền.`;
  }

  // 4. Tử Phủ đồng cung Dần / Thân
  if (pNames.has('Tử Vi') && pNames.has('Thiên Phủ') && (br === 'Dần' || br === 'Thân')) {
    return `Theo Thái Vi Phú trong Toàn Thư (“Tử Phủ đồng cung, chung thân phúc hậu”), cách Tử Phủ đồng cung tại ${primary.palaceName} (${br}) quy tụ hai đế tọa Nam – Bắc Đẩu, tượng trưng nền tảng ổn định và sức giữ căn cơ bền bỉ.`;
  }

  // 5. Sát Phá Lang on Mệnh–Tài–Quan tam hợp
  const [t1Idx, t2Idx] = getTamHopIndices(primary.branchIndex);
  const oppIdx = getXungChieuIndex(primary.branchIndex);
  const triadPalaces = [primary, findPalaceByBranch(allPalaces, t1Idx), findPalaceByBranch(allPalaces, t2Idx)]
    .filter((p): p is TopicPalaceInput => Boolean(p));
  const triadMajors = new Set(triadPalaces.flatMap((p) => p.majorStars.map((s) => s.name)));
  if (
    (id === 'ban-than' || id === 'nghe' || id === 'tai-dien') &&
    triadMajors.has('Thất Sát') &&
    triadMajors.has('Phá Quân') &&
    triadMajors.has('Tham Lang')
  ) {
    if (id === 'nghe') {
      return `Theo Cốt Tủy Phú trong Toàn Thư, tam hợp Quan Lộc (${br}) hội cách Sát Phá Tham, chủ đường nghề tiên phong, dẫn dắt cải tổ và bật uy tín qua thực chiến.`;
    }
    if (id === 'tai-dien') {
      return `Theo Cốt Tủy Phú trong Toàn Thư, tam hợp Tài Bạch (${br}) hội cách Sát Phá Tham, dòng tiền xoay mạnh theo quyết sách chủ động nên càng cần kỷ luật khóa chặt vốn gốc.`;
    }
    return `Theo Cốt Tủy Phú trong Toàn Thư, tam hợp ${primary.palaceName} (${br}) hội đủ cách Sát Phá Tham, chủ khí chất hành động quyết đoán, xoay chuyển mạnh trước biến cục.`;
  }

  // 6. Xương Khúc hội Mệnh
  if (id === 'ban-than') {
    const opp = findPalaceByBranch(allPalaces, oppIdx);
    const axisAll = new Set(
      [...triadPalaces, ...(opp ? [opp] : [])].flatMap((p) => [...allStarNamesOf(p)]),
    );
    if (axisAll.has('Văn Xương') && axisAll.has('Văn Khúc')) {
      return `Theo Thái Vi Phú trong Toàn Thư, tam phương quanh cung Mệnh (${br}) hội đủ cách Xương Khúc hội Mệnh, tôn thêm chiều sâu học thuật và khả năng diễn đạt rành mạch.`;
    }
  }

  // 7. Ch3 Điền Trạch Tử Tướng / Phúc Đức Cơ Cự when Tài Bạch is VCD
  if (id === 'tai-dien') {
    const dien = allPalaces.find((p) => p.palaceName === 'Điền Trạch');
    if (dien && namesOf(dien).has('Tử Vi') && namesOf(dien).has('Thiên Tướng') && (dien.branchVi === 'Thìn' || dien.branchVi === 'Tuất')) {
      return `Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư, cung Điền Trạch (${dien.branchVi}) lập thế Tử Tướng đồng cung tại La Võng, giữ nền nhà cửa công minh và bền gốc.`;
    }
    const opp = findPalaceByBranch(allPalaces, oppIdx);
    if (opp) {
      const oppMajors = namesOf(opp);
      if (oppMajors.has('Thiên Cơ') && oppMajors.has('Cự Môn') && (opp.branchVi === 'Mão' || opp.branchVi === 'Dậu')) {
        return `Theo Cốt Tủy Phú trong Toàn Thư, Tài Bạch (${br}) đón xung chiếu trực diện từ cách Cơ Cự đồng cung tại ${opp.palaceName} (${opp.branchVi}), lấy năng lực phân tích và minh bạch thỏa thuận làm nguồn sinh tài cốt lõi.`;
      }
    }
  }

  return undefined;
}

/**
 * Surfaces authentic Nam Phái classical Cách Cục deterministically from actual seated/triad stars.
 */
function detectNamPhaiCachCuc(
  id: CoreChapterDomain,
  primary: TopicPalaceInput | undefined,
  allPalaces: readonly TopicPalaceInput[],
): string | undefined {
  if (!primary || allPalaces.length < 12 || id === 'theo-nam') return undefined;
  const pNames = new Set(primary.majorStars.map((s) => s.name));
  const br = primary.branchVi;
  const [t1Idx, t2Idx] = getTamHopIndices(primary.branchIndex);
  const oppIdx = getXungChieuIndex(primary.branchIndex);
  const triadPalaces = [primary, findPalaceByBranch(allPalaces, t1Idx), findPalaceByBranch(allPalaces, t2Idx)]
    .filter((p): p is TopicPalaceInput => Boolean(p));
  const opp = findPalaceByBranch(allPalaces, oppIdx);
  const axisPalaces = [...triadPalaces, ...(opp ? [opp] : [])];
  const triadMajors = new Set(triadPalaces.flatMap((p) => p.majorStars.map((s) => s.name)));
  const axisMajors = new Set([
    ...axisPalaces.flatMap((p) => p.majorStars.map((s) => s.name)),
    ...(primary.voChinhDieu ? primary.borrowedMajorStars.map((s) => s.name) : []),
  ]);
  const oppMajors = new Set((opp?.majorStars ?? []).map((s) => s.name));

  if (pNames.has('Liêm Trinh') && pNames.has('Thất Sát') && br === 'Mùi') {
    return `Tại ${primary.palaceName} (Mùi) lập cách Liêm Sát Mùi (trục Sát Phá Tham), chủ bản lĩnh dứt khoát và tự lực lập nghiệp.`;
  }
  if (pNames.has('Tử Vi') && pNames.has('Tham Lang') && (br === 'Mão' || br === 'Dậu')) {
    return `Bản cung ${primary.palaceName} (${br}) mang cách Tử Tham ${br} (Đào Hoa Phạm Chủ), giàu sức hút và khéo xoay xở nhưng cần giữ chừng mực trước cám dỗ hào nhoáng.`;
  }
  if (pNames.has('Phá Quân') && primary.majorStars.length === 1 && (br === 'Tý' || br === 'Ngọ')) {
    return `Phá Quân độc thủ tại ${primary.palaceName} (${br}) hợp cách Anh Tinh Nhập Miếu, chủ sức tiên phong cải tổ mạnh mẽ, dám mở lối riêng và lập công từ tay trắng.`;
  }
  if (pNames.has('Thái Dương') && pNames.has('Thái Âm') && (br === 'Sửu' || br === 'Mùi')) {
    return `Tại ${primary.palaceName} (${br}) lập cách Nhật Nguyệt đồng cung (${br}), dung hòa hai chiều sáng – trầm nên càng điềm tĩnh giữ một hướng thì càng bền lực.`;
  }
  if (pNames.has('Tử Vi') && pNames.has('Thiên Tướng') && (br === 'Thìn' || br === 'Tuất')) {
    return `Tại ${primary.palaceName} (${br}) thành cách Tử Tướng đồng cung tại La Võng, trọng nề nếp, chữ tín và sức giữ cơ nghiệp vững vàng.`;
  }
  if (pNames.has('Tử Vi') && pNames.has('Thiên Phủ') && (br === 'Dần' || br === 'Thân')) {
    return `Tại ${primary.palaceName} (${br}) lập cách Tử Phủ đồng cung, khí độ chững chạc, khéo nắm việc lớn và giữ gốc chắc tay.`;
  }
  if (pNames.has('Cự Môn') && pNames.has('Thái Dương') && (br === 'Dần' || br === 'Thân')) {
    return `Tại ${primary.palaceName} (${br}) hợp cách Cự Nhật đồng cung (${br}), lời nói có trọng lượng, hợp lập thân bằng uy tín chuyên môn và diễn đạt sáng rõ.`;
  }
  if (
    (pNames.has('Cự Môn') && oppMajors.has('Thái Dương')) ||
    (pNames.has('Thái Dương') && oppMajors.has('Cự Môn')) ||
    (primary.voChinhDieu &&
      primary.borrowedMajorStars.some((s) => s.name === 'Cự Môn') &&
      primary.borrowedMajorStars.some((s) => s.name === 'Thái Dương'))
  ) {
    const cuNhatRole =
      id === 'nghe'
        ? 'hợp nghề tư vấn, giảng dạy, truyền đạt và dựng vị thế bằng lập luận minh bạch'
        : id === 'tai-dien'
          ? 'nguồn thu mở rộng nhờ chữ tín phát ngôn và thỏa thuận rành mạch'
          : 'lời nói sáng rõ, càng giữ thái độ công minh thì càng dễ tụ uy tín';
    return `Trục ${primary.palaceName} (${br}) lập thế Cự Nhật chiếu hội, ${cuNhatRole}.`;
  }
  if (
    axisMajors.has('Thiên Cơ') &&
    axisMajors.has('Thái Âm') &&
    axisMajors.has('Thiên Đồng') &&
    axisMajors.has('Thiên Lương')
  ) {
    const cndlByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': `Tam phương quanh Mệnh (${br}) hội đủ cách Cơ Nguyệt Đồng Lương, hợp lối rèn nền bài bản, điềm đạm và bền sức theo đường dài.`,
      nghe: `Tam phương quanh Quan Lộc (${br}) hội cách Cơ Nguyệt Đồng Lương, sở trường chuyên môn sâu, cố vấn, kỹ thuật và vận hành quy củ trong tổ chức.`,
      'tai-dien': `Tam phương quanh Tài Bạch (${br}) lập thế Cơ Nguyệt Đồng Lương, tài khí hợp tích tiểu thành đại từ chuyên môn ổn định hơn là đánh cược nóng.`,
      'tinh-cam': `Tam phương quanh Phu Thê (${br}) hội thế Cơ Nguyệt Đồng Lương, thiên về gia đạo ôn hòa, lấy sự thấu hiểu và nề nếp làm điểm giữ ấm.`,
      'theo-nam': `Tam phương quanh ${primary.palaceName} (${br}) hội cách Cơ Nguyệt Đồng Lương, thuận đi chắc từng bước theo kế hoạch đã định.`,
    };
    return cndlByDomain[id];
  }
  if (
    (id === 'ban-than' || id === 'nghe' || id === 'tai-dien') &&
    triadMajors.has('Thất Sát') &&
    triadMajors.has('Phá Quân') &&
    triadMajors.has('Tham Lang')
  ) {
    if (id === 'nghe') {
      return `Tam hợp quanh Quan Lộc (${br}) hội cách Sát Phá Tham, chủ đường nghề thực chiến, hợp vai trò tiên phong, cải tổ và trực tiếp cầm trịch trong môi trường biến động.`;
    }
    if (id === 'tai-dien') {
      return `Tam hợp quanh Tài Bạch (${br}) hội cách Sát Phá Tham, dòng tiền lên xuống mạnh theo nhịp mạo hiểm – đột phá nên càng cần kỷ luật khóa chặt vốn gốc.`;
    }
    return `Tam hợp quanh ${primary.palaceName} (${br}) hội cách Sát Phá Tham, chủ khí chất tự lập quyết đoán, gặp chuyển cục càng bật rõ bản lĩnh xoay trục.`;
  }
  if (
    (id === 'ban-than' || id === 'nghe' || id === 'tai-dien') &&
    triadMajors.has('Tử Vi') &&
    triadMajors.has('Thiên Phủ') &&
    (triadMajors.has('Vũ Khúc') || triadMajors.has('Thiên Tướng'))
  ) {
    if (id === 'nghe') {
      return `Tam hợp Quan Lộc (${br}) quy tụ thế Tử Phủ Vũ Tướng, thuận vị thế quản trị, điều phối hệ thống và giữ chữ tín tổ chức bền lâu.`;
    }
    if (id === 'tai-dien') {
      return `Tam hợp Tài Bạch (${br}) hội thế Tử Phủ Vũ Tướng, mạch tài chính thiên về giữ gốc chắc tay và tích lũy tài sản bền vững.`;
    }
    return `Tam hợp ${primary.palaceName} (${br}) quy tụ thế Tử Phủ Vũ Tướng, thiên về khí độ vững vàng, giữ chữ tín và tích lũy bền gốc.`;
  }
  return undefined;
}

function buildDedicatedDienTrachSentence(
  dienPalace: TopicPalaceInput,
  silo: ReadingSiloId,
  bacPhaiContext?: BacPhaiContextInput,
  alreadyMentionedTuTuong = false,
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const isVcd = dienPalace.voChinhDieu || dienPalace.majorStars.length === 0;
  const marks = isBacPhai
    ? []
    : [dienPalace.tuanTrung ? 'Tuần Trung' : '', dienPalace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `, có ${marks.join(' và ')} tiết chế` : '';

  if (isBacPhai) {
    const starDesc = !isVcd
      ? `có ${dienPalace.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')} tọa thủ`
      : dienPalace.borrowedMajorStars.length > 0
        ? `Vô Chính Diệu, đối cung xung chiếu ${dienPalace.borrowedMajorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')}`
        : 'thuộc thế Vô Chính Diệu';
    const dienFlights = (bacPhaiContext?.outboundFlights ?? []).filter(
      (f) => f.fromBranchIndex === dienPalace.branchIndex,
    );
    const loc = dienFlights.find((f) => f.transform === 'Hóa Lộc');
    const ky = dienFlights.find((f) => f.transform === 'Hóa Kỵ');
    const phiParts: string[] = [];
    if (loc) {
      phiParts.push(
        loc.isSelfTransform
          ? `${loc.starName} Ly Tâm Tự Hóa Lộc`
          : `phi ${loc.starName} Hóa Lộc nhập ${loc.targetPalaceName}`,
      );
    }
    if (ky) {
      phiParts.push(
        ky.isSelfTransform
          ? `${ky.starName} Ly Tâm Tự Hóa Kỵ`
          : `phi ${ky.starName} Hóa Kỵ nhập ${ky.targetPalaceName}${ky.oppositePalaceName ? ` (xung ${ky.oppositePalaceName})` : ''}`,
      );
    }
    const phiTail =
      phiParts.length > 0
        ? `; cung can Điền Trạch ${phiParts.join(' và ')}, phản ánh trực tiếp khả năng tụ giữ điền sản`
        : ', giữ vai trò cung Khố đối chiếu trực tiếp với dòng lưu chuyển của Tài Bạch';
    return ensureSentence(`Xét riêng cung Điền Trạch (${dienPalace.branchVi}), bản cung ${starDesc}${phiTail}`);
  }

  // Nam Phái & Toàn Thư: star brightness + Tứ Hóa + Tử Tướng Cách Cục (when present) + Tuần/Triệt
  if (!isVcd) {
    const names = new Set(dienPalace.majorStars.map((s) => s.name));
    const starsList = dienPalace.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ');
    const brLevels = dienPalace.majorStars
      .map((s) => localizeBrightnessVi(s.brightness, silo))
      .filter((b): b is string => Boolean(b));
    const hasBright = brLevels.some((b) => b === 'Miếu' || b === 'Vượng' || b === 'Đắc');
    const hasHam = brLevels.some((b) => b === 'Hãm' || b === 'Bất đắc địa');
    const hasKy = dienPalace.majorStars.some((s) => s.sihuaTransform === 'Hóa Kỵ');
    const hasLocKhoa = dienPalace.majorStars.some(
      (s) => s.sihuaTransform === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Khoa',
    );
    const cachTag =
      silo === 'toan-thu' &&
      !alreadyMentionedTuTuong &&
      names.has('Tử Vi') &&
      names.has('Thiên Tướng') &&
      (dienPalace.branchVi === 'Thìn' || dienPalace.branchVi === 'Tuất')
        ? ' hợp cách Tử Tướng đồng cung'
        : '';
    const outlook = hasKy || hasHam
      ? 'nhắc giữ giấy tờ nhà đất thật minh bạch, tránh xuống tiền theo cảm tính khi hoàn cảnh chưa chín'
      : hasBright || hasLocKhoa
        ? 'tạo nền điền sản vững chãi, thuận tích lũy gia cơ lâu dài và chăm chút không gian sống khang trang'
        : 'gợi nhịp tạo dựng nhà cửa ổn định từng bước theo sức tích lũy thực tế';
    return ensureSentence(
      `Xét riêng cung Điền Trạch (${dienPalace.branchVi}), bản cung có ${starsList}${cachTag}${markSuffix}, ${outlook}`,
    );
  }
  const borrowedList = dienPalace.borrowedMajorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ');
  return ensureSentence(
    `Về nền nhà cửa, cung Điền Trạch (${dienPalace.branchVi}) thuộc thế Vô Chính Diệu${markSuffix}${borrowedList ? `, mượn chiếu ${borrowedList}` : ''}, nên ưu tiên tính minh bạch sở hữu và tích lũy bền gốc từng nấc`,
  );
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
  readonly silo?: ReadingSiloId | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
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
    silo = 'nam-phai',
    bacPhaiContext,
  } = params;
  const isBacPhai = silo === 'bac-phai-phi-tinh';

  const primary = palaces[0];
  const secondary = palaces[1];
  const sentences: string[] = [];

  const isConfirmedActiveDaiHan = Boolean(
    primary &&
      spine.activeDaiHanPalace &&
      spine.activeDaiHanPalace.branchIndex === primary.branchIndex,
  );
  const priorChapterRef =
    id === 'theo-nam' && primary && isConfirmedActiveDaiHan
      ? getEarlierChapterRefForPalace(primary.palaceName)
      : undefined;

  if (primary && priorChapterRef) {
    // Anti-Clone Ch 6 guard: cross-reference earlier chapter ONCE here (never repeat in Interactions!)
    const dhMeta = palaceAgeByBranch?.[primary.branchIndex];
    const spanTag =
      dhMeta?.daiHanStartAge !== undefined && dhMeta?.daiHanEndAge !== undefined
        ? ` (${dhMeta.daiHanStartAge}–${dhMeta.daiHanEndAge} tuổi Âm)`
        : '';
    const starNames =
      !primary.voChinhDieu && primary.majorStars.length > 0
        ? primary.majorStars.map((s) => s.name).join(' – ')
        : primary.borrowedMajorStars.length > 0
          ? isBacPhai
            ? `Vô Chính Diệu, đối cung xung chiếu ${primary.borrowedMajorStars.map((s) => s.name).join(' – ')}`
            : `Vô Chính Diệu mượn chiếu ${primary.borrowedMajorStars.map((s) => s.name).join(' – ')}`
          : 'Vô Chính Diệu';
    const continuityByPalace: Readonly<Record<string, string>> = {
      'Mệnh': 'vốn nối tiếp mạch bản mệnh cốt lõi',
      'Quan Lộc': 'vốn nối tiếp trục sự nghiệp nơi cung Quan Lộc',
      'Tài Bạch': 'vốn nối tiếp mạch tài khí nơi cung Tài Bạch',
      'Phu Thê': 'vốn nối tiếp mạch gia đạo và cam kết đồng hành',
    };
    const continuityPhrase = continuityByPalace[primary.palaceName] ?? 'vốn nối tiếp nền gốc của lá số';
    if (isBacPhai) {
      sentences.push(
        ensureSentence(
          `Đại Vận 10 năm${spanTag} đặt cung Thể vận hành tại ${primary.palaceName} (${primary.branchVi}), ${continuityPhrase}; trong năm ${targetYear ?? 'đang xét'}, trục 18 sao ${starNames} tiếp nhận trực tiếp các mũi Phi Tứ Hóa lưu động`,
        ),
      );
      if (thanPalace && thanPalace.branchIndex === primary.branchIndex) {
        sentences.push(
          ensureSentence(
            `Vì đây đồng thời là cung an Thân, mọi mũi Phi Hóa chạm ${primary.palaceName} trong năm ${targetYear ?? 'nay'} đều kéo theo chuyển biến sâu cho quỹ đạo trung vận`,
          ),
        );
      }
    } else if (silo === 'toan-thu') {
      sentences.push(
        ensureSentence(
          `Đại Hạn 10 năm${spanTag} an tại cung ${primary.palaceName} (${primary.branchVi}), ${continuityPhrase}; bước vào năm ${targetYear ?? 'đang xét'}, cục diện ${starNames} giữ vai trò chốt nhịp chính của toàn chu kỳ`,
        ),
      );
      if (thanPalace && thanPalace.branchIndex === primary.branchIndex) {
        sentences.push(
          ensureSentence(
            `Đáng chú ý, đây cũng chính là cung an Thân nên ảnh hưởng của ${primary.palaceName} tăng gấp đôi trong mọi lựa chọn trọng yếu năm ${targetYear ?? 'nay'}`,
          ),
        );
      }
    } else {
      sentences.push(
        ensureSentence(
          `Đại vận 10 năm${spanTag} đang đi thẳng qua cung ${primary.palaceName} (${primary.branchVi}), ${continuityPhrase}; đặt vào trục năm ${targetYear ?? 'đang xét'}, sắc thái ${starNames} bước từ chiều sâu thường nhật lên thành trục quyết định toàn chu kỳ`,
        ),
      );
      if (thanPalace && thanPalace.branchIndex === primary.branchIndex) {
        sentences.push(
          ensureSentence(
            `Đáng chú ý, đây đồng thời là cung an Thân nên sức nặng điều phối của ${primary.palaceName} nhân đôi: mọi lựa chọn lớn trong năm ${targetYear ?? 'nay'} đều kéo theo tác động dài hơi lên quỹ đạo trung vận`,
          ),
        );
      }
    }
    if (!isBacPhai) {
      const residentSat = extractResidentPhuTinh(primary, 'sat', silo);
      if (residentSat.length > 0) {
        sentences.push(
          ensureSentence(
            `Ngay tại cung nhập hạn có ${joinListVi(residentSat.slice(0, 3))} đồng cung, nhắc siết kỷ luật và kiểm chứng trước các quyết định dồn lực`,
          ),
        );
      }
      if (secondary) {
        const secSnap = snapshotFromPalace(secondary, palaceAgeByBranch?.[secondary.branchIndex], silo);
        const secSat = extractResidentPhuTinh(secondary, 'sat', silo);
        const secMark = secondary.tuanTrung || secondary.trietLo ? ` có ${palaceMarkLabel(secondary)} giữ nhịp` : '';
        sentences.push(
          ensureSentence(
            `Trên lớp biến động ngắn hạn, Tiểu Hạn năm ${targetYear ?? 'nay'} đặt chân vào ${describeSnapshotBrief(secSnap, true, silo)}${secMark}${secSat.length > 0 ? ` kèm ${joinListVi(secSat.slice(0, 2))}` : ''}, kéo trọng tâm hành động về nhịp tự điều chỉnh thực tế`,
          ),
        );
      }
    } else {
      // Bắc Phái Ch6 Core: focus strictly on dynamic Lưu Niên / Lai Nhân Cung pivot without echoing Lead's Đại Vận Kỵ!
      const dynCore = describeDynamicAnnualCoreBacPhai(spine, targetYear, bacPhaiContext, params.chapterLedger);
      if (dynCore) sentences.push(trimClauseToWordBudget(dynCore, 42));
    }
    if (spine.activeLuuNienPalace && spine.activeLuuNienPalace.branchIndex !== primary.branchIndex) {
      const ln = spine.activeLuuNienPalace;
      const lnSat = isBacPhai ? [] : extractResidentPhuTinh(ln, 'sat', silo);
      const lnDetail = lnSat.length > 0 ? ` (có ${joinListVi(lnSat.slice(0, 2))} kích động)` : '';
      sentences.push(
        ensureSentence(
          isBacPhai
            ? `Song hành cùng Đại Vận, Lưu Niên ${targetYear ?? ''} rơi vào cung ${ln.palaceName} (${ln.branchVi}), mở điểm kích hoạt động trên mặt bằng 12 cung`
            : silo === 'toan-thu'
              ? `Bên cạnh đó, Lưu Niên ${targetYear ?? ''} đi qua cung ${ln.palaceName} (${ln.branchVi})${lnDetail}, góp thêm tác động ngoại cảnh cần cân nhắc`
              : `Song song đó, Lưu Niên ${targetYear ?? ''} tại cung ${ln.palaceName} (${ln.branchVi})${lnDetail} tạo thêm biến số ngoại cảnh đòi hỏi phân bổ sức lực tỉnh táo`,
        ),
      );
    }
  } else if (primary) {
    const isVcd = primary.voChinhDieu || primary.majorStars.length === 0;
    if (isVcd) {
      sentences.push(describeVcdStructure(primary, allPalaces, id, silo));
    } else {
      const firstStar = primary.majorStars[0]!;
      const secondStar = primary.majorStars[1];
      const t1 = MAJOR_STAR_DOMAIN_TRAITS[firstStar.name]?.[id];
      const t2 = secondStar ? MAJOR_STAR_DOMAIN_TRAITS[secondStar.name]?.[id] : undefined;
      const star1Br = !isBacPhai ? localizeBrightnessVi(firstStar.brightness, silo) : undefined;
      const star2Br = !isBacPhai && secondStar ? localizeBrightnessVi(secondStar.brightness, silo) : undefined;
      const star1Label = star1Br ? `${firstStar.name} (${star1Br})` : firstStar.name;
      const star2Label = secondStar ? (star2Br ? `${secondStar.name} (${star2Br})` : secondStar.name) : '';

      const rawStarTraitLine = t1 && t2 && secondStar
        ? `Tại bản cung ${primary.palaceName} (${primary.branchVi}), ${star1Label} mang sắc thái ${t1.split(',')[0]} phối hợp với ${star2Label} gợi ${t2}`
        : t1
          ? `Tại bản cung ${primary.palaceName} (${primary.branchVi}), ${star1Label} định hình ${t1}`
          : `Bản cung ${primary.palaceName} (${primary.branchVi}) lấy trục ${primary.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')} làm nòng cốt`;

      // Anti-Echo: if Lead already emitted this exact star trait sentence, open Core with domain-distinct framing (ZERO cross-chapter clones!)
      const alreadyInLead = params.chapterLedger?.emittedFingerprints.has(
        fingerprintText(t1 ? `${firstStar.name} gợi ${t1}` : ''),
      );
      if (!alreadyInLead) {
        sentences.push(trimClauseToWordBudget(rawStarTraitLine, id === 'ban-than' ? 34 : 42));
      } else {
        const starList = primary.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ');
        const deepLeadByDomain: Readonly<Record<CoreChapterDomain, string>> = isBacPhai
          ? {
              'ban-than': `Xét lõi 18 sao tại cung ${primary.palaceName} (${primary.branchVi}), bộ ${starList} đóng vai trò trạm tiếp nhận các mũi Phi Tứ Hóa về bản mệnh`,
              nghe: `Trong trục 18 sao nơi cung ${primary.palaceName} (${primary.branchVi}), ${starList} quyết định phương thức dụng công và chuyển hóa lực Phi Hóa thành vị thế`,
              'tai-dien': `Trên trục tài sản tại cung ${primary.palaceName} (${primary.branchVi}), ${starList} làm điểm neo thu giữ khi các mũi Phi Lộc – Phi Kỵ lưu chuyển`,
              'tinh-cam': `Đặt trong mạch đối ứng tại cung ${primary.palaceName} (${primary.branchVi}), ${starList} bộc lộ cách phản ứng cảm xúc trước tác động từ Tha Cung`,
              'theo-nam': `Tại cung vận ${primary.palaceName} (${primary.branchVi}), bộ ${starList} đóng vai trò cung Thể tiếp nhận các mũi Phi Hóa động suốt năm`,
            }
          : {
              'ban-than': `Ở tầng cấu trúc nội tại của cung ${primary.palaceName} (${primary.branchVi}), trọng lực cốt cách dồn thẳng lên bộ ${starList}`,
              nghe: `Xét lõi nghề nghiệp tại cung ${primary.palaceName} (${primary.branchVi}), ${starList} định hình cách dụng công và dựng uy tín lâu dài`,
              'tai-dien': `Nhìn thẳng vào mạch tích lũy của cung ${primary.palaceName} (${primary.branchVi}), ${starList} giữ vai trò chốt nhịp thu – chi`,
              'tinh-cam': `Đặt vào chiều sâu gia đạo tại cung ${primary.palaceName} (${primary.branchVi}), ${starList} phản ánh nếp gắn bó và ngưỡng thấu hiểu bền lâu`,
              'theo-nam': `Trên trục nhập hạn tại cung ${primary.palaceName} (${primary.branchVi}), bộ ${starList} dẫn dắt sắc thái chủ đạo suốt chu kỳ năm`,
            };
        sentences.push(ensureSentence(deepLeadByDomain[id]));
      }

      if (id === 'ban-than' && spine.menhThanArcVi) {
        // Weave Thân cư right into Core sentences[0] so it NEVER gets trimmed out in any of the 3 schools!
        const lead0 = sentences.length > 0 ? sentences[0]!.replace(/[.!?]+$/, '') : '';
        if (lead0) {
          sentences[0] = ensureSentence(`${lead0}; đồng thời ${lowerFirstVi(spine.menhThanArcVi)}`);
        } else {
          sentences.push(ensureSentence(spine.menhThanArcVi));
        }
      }

      // Surface resident pure sát/bại tinh ONLY for non-Bắc-Phái silos!
      if (!isBacPhai) {
        const residentSat = extractResidentPhuTinh(primary, 'sat', silo);
        const residentCat = extractResidentPhuTinh(primary, 'cat', silo).filter(
          (lbl) => extractBaseStarName(lbl) !== 'Đào Hoa',
        );
        if (residentSat.length > 0 && id === 'theo-nam') {
          sentences.push(
            ensureSentence(
              `Ngay tại cung nhập hạn ${primary.palaceName} (${primary.branchVi}), ${joinListVi(residentSat.slice(0, 2))} dễ khuấy động va chạm bất ngờ${residentCat.length > 0 ? `; may có ${joinListVi(residentCat.slice(0, 2))} đồng cung đỡ lực phần nào` : ''}`,
            ),
          );
        }
      }

      // Tuần/Triệt modulation ONLY for Nam Phái / Toàn Thư; Bắc Phái uses Phi Tứ Hóa / Tự Hóa instead!
      const ttMod = isBacPhai
        ? ''
        : describeTuanTrietModulation(primary, spine.lifeStage, spine.isPostThirty, spine.nominalAge);
      const brNuance = describeBrightnessNuance(
        primary.majorStars,
        spine.lifeStage,
        primary.palaceName,
        id,
        primary.branchIndex,
        silo,
      );
      if (ttMod) {
        sentences.push(trimClauseToWordBudget(ttMod, 36));
      } else if (brNuance && !isBacPhai) {
        sentences.push(trimClauseToWordBudget(brNuance, 30));
      } else if (isBacPhai) {
        const phiCore = describeBacPhaiChapterPhiTinhSummary(
          id,
          palaces,
          bacPhaiContext,
          allPalaces,
          spine,
          params.chapterLedger,
        );
        if (phiCore && !params.chapterLedger?.emittedFingerprints.has(fingerprintText(phiCore))) {
          params.chapterLedger?.emittedFingerprints.add(fingerprintText(phiCore));
          recordEmittedTuHoaKeys(phiCore, params.chapterLedger);
          sentences.push(trimClauseToWordBudget(phiCore, 44));
        }
      }
    }

    // Surface authentic classical Cách Cục for Toàn Thư & Nam Phái!
    let emittedTuTuongInCore = false;
    if (silo === 'toan-thu') {
      const cachCuc = detectToanThuCachCuc(id, primary, allPalaces, {
        activeDaiHanBranch: spine.activeDaiHanPalace?.branchIndex ?? null,
        lunarYearStemVi: spine.natalYearStemVi ?? null,
      });
      const alreadyCoveredInLead = Boolean(
        cachCuc &&
          params.chapterLedger &&
          ([...params.chapterLedger.emittedFingerprints].some((fp) => {
            const nameHit = cachCuc.match(/cách cục\s+([^(\n,]+?)(?:\s+tại|\s*\()/i)?.[1]?.trim().toLowerCase();
            return Boolean(nameHit && nameHit.length >= 6 && fp.includes(nameHit));
          }) ||
            params.chapterLedger.emittedFingerprints.has(fingerprintText(cachCuc))),
      );
      if (cachCuc && !alreadyCoveredInLead) {
        if (/Tử Tướng đồng cung/i.test(cachCuc)) emittedTuTuongInCore = true;
        sentences.push(trimClauseToWordBudget(cachCuc, 56));
      }
    } else if (silo === 'nam-phai') {
      const npCachCuc = detectNamPhaiCachCuc(id, primary, allPalaces);
      if (npCachCuc) {
        sentences.push(trimClauseToWordBudget(npCachCuc, 36));
      }
      if (spine.isFemale && (id === 'ban-than' || id === 'tinh-cam')) {
        const femaleNote =
          id === 'ban-than'
            ? `Xét theo nếp luận nữ mệnh Nam Phái, trục Mệnh – Phúc Đức – Phu Thê luôn đi liền nhau: giữ vững tâm an và sự tự chủ thì cả đường gia đạo lẫn sự nghiệp đều thuận.`
            : `Với nữ mệnh, cung Phu Thê đi liền với nền Phúc Đức; khi hai bên giữ được lòng tôn trọng và chia sẻ việc nhà thì mái ấm càng thêm êm thuận.`;
        sentences.push(femaleNote);
      }
    }

    if (isVcd && id === 'ban-than' && spine.menhThanArcVi) {
      if (sentences.length > 0) {
        const s0 = sentences[0]!;
        const firstDotIdx = s0.indexOf('. ');
        if (firstDotIdx > 0) {
          const firstS = s0.slice(0, firstDotIdx).replace(/[.!?]+$/, '');
          const restS = s0.slice(firstDotIdx + 2);
          sentences[0] = `${firstS}; đồng thời ${lowerFirstVi(spine.menhThanArcVi.replace(/[.!?]+$/, ''))}. ${restS}`;
        } else {
          sentences[0] = ensureSentence(`${s0.replace(/[.!?]+$/, '')}; đồng thời ${lowerFirstVi(spine.menhThanArcVi)}`);
        }
      } else {
        sentences.push(ensureSentence(spine.menhThanArcVi));
      }
    }

    if (id === 'ban-than' && spine.menhCucPlainVi) {
      sentences.push(trimClauseToWordBudget(spine.menhCucPlainVi, 32));
    }

    if (
      thanPalace &&
      spine.thanDomainChapterId === id &&
      id !== 'ban-than' &&
      thanPalace.palaceName !== 'Mệnh'
    ) {
      if (isBacPhai) {
        const bpPostNote = spine.isPostThirty
          ? 'trực tiếp chi phối trọng tâm hậu vận từ sau tuổi 30'
          : 'trở thành trục hội tụ hậu vận qua trung – hậu kỳ';
        sentences.push(
          ensureSentence(
            `Cung Thân đồng thời cư tại ${thanPalace.palaceName} (${thanPalace.branchVi}), nên mảng này ${bpPostNote}`,
          ),
        );
      } else {
        const postNote = spine.isPostThirty
          ? 'đang nắm vai trò điều phối ngày càng rõ từ sau ngưỡng 30 tuổi'
          : 'là đích hội tụ dài hơi từ trung vận trở đi';
        sentences.push(
          ensureSentence(
            `Đáng lưu ý, cung Thân an trực tiếp tại ${thanPalace.palaceName} (${thanPalace.branchVi}), khiến mảng này ${postNote} thay vì chỉ đứng như một nhánh phụ`,
          ),
        );
      }
    }

    if (id === 'ban-than' && spine.chartThesisVi) {
      sentences.push(ensureSentence(spine.chartThesisVi));
    }

    // Tràng Sinh / Thái Tuế atmospheric depth — STRICTLY excluded in `bac-phai-phi-tinh`!
    if (!isBacPhai && id !== 'ban-than' && primary.trangSinhLabel) {
      const tsLine = describeTrangSinhNuance(primary, id);
      if (tsLine) {
        sentences.push(trimClauseToWordBudget(tsLine, 34));
      }
    }
  }

  // Dedicated Điền Trạch analysis in Ch3 (`tai-dien`) across ALL 3 schools (NEVER truncated out!)
  const dienPalace =
    id === 'tai-dien'
      ? (secondary?.palaceName === 'Điền Trạch'
          ? secondary
          : allPalaces.find((p) => p.palaceName === 'Điền Trạch'))
      : undefined;
  if (id === 'tai-dien' && dienPalace) {
    const hasTuTuongAlready = sentences.some((s) => /Tử Tướng đồng cung/i.test(s));
    sentences.push(
      trimClauseToWordBudget(
        buildDedicatedDienTrachSentence(dienPalace, silo, bacPhaiContext, hasTuTuongAlready),
        42,
      ),
    );
  } else if (!priorChapterRef && secondary && !(isBacPhai && id === 'theo-nam')) {
    const secIsVcd = secondary.voChinhDieu || secondary.majorStars.length === 0;
    const secSnap = snapshotFromPalace(secondary, palaceAgeByBranch?.[secondary.branchIndex], silo);
    const secSat = isBacPhai ? [] : extractResidentPhuTinh(secondary, 'sat', silo);
    if (secIsVcd && id === 'ban-than') {
      const secCat = extractResidentPhuTinh(secondary, 'cat', silo);
      const catTag = secCat.length > 0 ? ` nhờ trợ lực từ ${joinListVi(secCat.slice(0, 3))}` : '';
      sentences.push(
        trimClauseToWordBudget(
          `Phối chiếu sang ${describeSnapshotBrief(secSnap, true, silo)}: cung Vô Chính Diệu này mở độ mềm cho nội tâm${catTag}`,
          30,
        ),
      );
    } else {
      const satTail = secSat.length > 0 && id === 'theo-nam' ? ` (cùng ${joinListVi(secSat.slice(0, 2))} tọa thủ)` : '';
      sentences.push(
        trimClauseToWordBudget(`Nối mạch sang ${describeSnapshotBrief(secSnap, true, silo)}${satTail} để đọc trọn cả trục`, 28),
      );
    }
  } else if (!priorChapterRef) {
    const companions = resolveCompanionPalaces(id, allPalaces, thanPalace, chapterEvidence, palaceAgeByBranch)
      .filter((c) => !palaces.some((p) => p.branchIndex === c.branchIndex))
      .slice(0, 2);
    if (companions.length > 0) {
      const relationPhrase =
        id === 'nghe'
          ? 'Đặt cạnh hai cung nâng lực nghề nghiệp là'
          : id === 'tinh-cam'
            ? 'Soi thêm nền liên đới gia đạo gồm'
            : 'Nối với các cung liên đới gồm';
      sentences.push(
        trimClauseToWordBudget(
          `${relationPhrase} ${companions.map((c) => describeSnapshotBrief(c, false, silo)).join(' và ')}`,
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
    if (!isBacPhai && tanBienBirthContext?.items[0]) {
      const birthCue = trimClauseToWordBudget(stripRepeatedDisclaimers(tanBienBirthContext.items[0].detailVi), 24);
      if (birthCue) sentences.push(birthCue);
    }
  }

  if (sentences.length === 0) {
    sentences.push(
      'Cấu trúc cung chủ và các cung liên đới được tổng hợp trực tiếp từ vị trí an sao trên lá số, tách bạch rõ chính tinh tọa thủ với sao mượn đối cung.',
    );
  }

  const coreWordBudget = id === 'tai-dien'
    ? (isBacPhai ? 52 : 74)
    : id === 'ban-than'
      ? (isBacPhai ? 48 : 64)
      : id === 'tinh-cam'
        ? (isBacPhai ? 80 : 78)
        : id === 'theo-nam'
          ? (isBacPhai ? 46 : 52)
          : (isBacPhai ? 52 : 66);
  return {
    id: `${id}-core`,
    kind: 'core',
    headingVi: getCoreHeading(id, targetYear, silo),
    bodyVi: trimCorePreservingAnchors(sentences, coreWordBudget),
  };
}

// ---------------------------------------------------------------------------
// Layer 3: Section 2 — Dynamic 3-Ring Spatial Weighting (50/30/20),
//          Functional Phụ Tinh Synthesis, Pure Tứ Hóa, ZERO Cloned Templates!
// ---------------------------------------------------------------------------

const NGA_CUNG_PALACES_SET: ReadonlySet<string> = new Set([
  'Mệnh',
  'Tài Bạch',
  'Quan Lộc',
  'Điền Trạch',
  'Phúc Đức',
  'Tật Ách',
]);

function getBacPhaiCungRoleVi(palaceName: string): 'Ngã Cung' | 'Tha Cung' {
  return NGA_CUNG_PALACES_SET.has(palaceName) ? 'Ngã Cung' : 'Tha Cung';
}

function describeTamPhuongDynamic(
  id: CoreChapterDomain,
  primary: TopicPalaceInput,
  tp: ReadingTamPhuongSnapshot,
  silo: ReadingSiloId = 'nam-phai',
): string[] {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const out: string[] = [];
  const opp = tp.opposite;
  const t1 = tp.triads[0];
  const t2 = tp.triads[1];
  const primaryVcd = primary.voChinhDieu || primary.majorStars.length === 0;
  const oppText = opp ? describeSnapshotCompact(opp, silo) : '';
  const triadPairText =
    t1 && t2 ? `${describeSnapshotCompact(t1, silo)} và ${describeSnapshotCompact(t2, silo)}` : t1 ? describeSnapshotCompact(t1, silo) : '';
  const oppVcd = Boolean(opp && (opp.voChinhDieu || opp.directMajorStarsVi.length === 0));
  const v = (primary.branchIndex + (id === 'ban-than' ? 0 : id === 'nghe' ? 1 : id === 'tai-dien' ? 2 : id === 'tinh-cam' ? 3 : 4)) % 4;

  if (isBacPhai) {
    const primaryRole = getBacPhaiCungRoleVi(primary.palaceName);
    if (opp) {
      const oppRole = getBacPhaiCungRoleVi(opp.palaceName);
      if (primaryVcd) {
        out.push(
          ensureSentence(
            `Vì ${primary.palaceName} (${primaryRole}) thuộc thế Vô Chính Diệu, lực đối cung xung chiếu từ ${oppRole} ${oppText} giữ vai trò dẫn khí chủ đạo trên trục Thể–Dụng`,
          ),
        );
      } else if (oppVcd) {
        out.push(
          ensureSentence(
            `Trên trục cung vị đối ứng của ${primary.palaceName} (${primaryRole}), ${oppRole} ${oppText} mở chiều tiếp nhận khí Phi Tứ Hóa nhập / xung hai chiều`,
          ),
        );
      } else {
        const bpOppFramesByDomain: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
          'ban-than': [
            `Trên trục Mệnh (${primaryRole}) đối chiếu sang ${oppRole} ${oppText}, các mũi Phi Tứ Hóa hai chiều cho thấy bản mệnh tự cầm lái hay dễ bị ngoại cảnh kéo lệch`,
            `Đối cung ${oppRole} ${oppText} đứng trước ${primary.palaceName} (${primaryRole}), mở mặt đối chiếu trực diện cho các mũi Phi Lộc – Phi Kỵ xuất từ bản mệnh`,
          ],
          nghe: [
            `Nhìn từ ${primary.palaceName} (${primaryRole}) sang đối cung ${oppRole} ${oppText}, chiều Phi Hóa giữa công việc và đối tác quyết định độ vững vị thế nghề nghiệp`,
            `Trục Quan Lộc (${primaryRole}) nối đối cung ${oppRole} ${oppText} làm rõ nơi dụng công sinh thành quả và chỗ dễ hao sức bởi cam kết ngoài lề`,
          ],
          'tai-dien': [
            `Trục ${primary.palaceName} (${primaryRole}) đối ứng ${oppRole} ${oppText} đo thẳng nhịp tiền vào – tiền ra qua các mũi Phi Lộc và Phi Kỵ`,
            `Soi từ ${primary.palaceName} (${primaryRole}) qua đối cung ${oppRole} ${oppText}, dòng tài khí bộc lộ rõ điểm tụ của và chỗ dễ rò rỉ khi xoay vòng`,
          ],
          'tinh-cam': [
            `Đặt ${primary.palaceName} (${primaryRole}) đối diện ${oppRole} ${oppText}, chiều Phi Hóa giữa công việc và gia đạo quyết định độ ấm êm hay căng thẳng lứa đôi`,
            `Trên tuyến ${primary.palaceName} (${primaryRole}) – ${oppRole} ${oppText}, lực Phi Tứ Hóa phản ánh thẳng mức độ ăn khớp trong cách ứng xử hằng ngày`,
          ],
          'theo-nam': [
            `Trên trục cung vận ${primary.palaceName} (${primaryRole}) chiếu sang ${oppRole} ${oppText}, các mũi Phi Hóa động quyết định điểm mở cửa và điểm va chạm trong năm`,
            `Đối chiếu ${primary.palaceName} (${primaryRole}) cùng ${oppRole} ${oppText} chỉ rõ cung đón Lộc động và cung chịu xung Kỵ suốt chu kỳ`,
          ],
        };
        const pool = bpOppFramesByDomain[id];
        out.push(ensureSentence(pool[v % pool.length]!));
      }
    }
    if (t1 && t2) {
      const t1Role = getBacPhaiCungRoleVi(t1.palaceName);
      const t2Role = getBacPhaiCungRoleVi(t2.palaceName);
      const groupPhrase =
        primaryRole === t1Role && primaryRole === t2Role
          ? 'cùng nằm trong Ngã Cung'
          : 'tạo mạch Ngã Cung / Tha Cung liên kết';
      const bpAxisFrames: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
        'ban-than': [
          `Trên trục cung vị đối ứng, ${triadPairText} ${groupPhrase}, đo mức tự chủ khi các mũi Phi Tứ Hóa nhập / xung về bản mệnh`,
          `Mạch Ngã Cung / Tha Cung liên kết qua ${triadPairText} kiểm chứng độ bền của Mệnh khi Phi Tứ Hóa nhập / xung giữa công việc và tài chính`,
          `Đối ứng cùng ${triadPairText}, ${groupPhrase}, trục Mệnh – Tài – Quan cho thấy khí Phi Tứ Hóa vận hành chủ động hay phụ thuộc ngoại lực`,
          `Qua trục cung vị đối ứng gồm ${triadPairText}, mạch Ngã Cung / Tha Cung liên kết phản ánh khả năng giữ chủ quyền quyết định của bản mệnh`,
        ],
        nghe: [
          `Qua trục cung vị đối ứng gồm ${triadPairText}, mạch Ngã Cung / Tha Cung liên kết cho thấy cách Quan Lộc chuyển hóa lực Phi Tứ Hóa nhập / xung thành thành quả`,
          `Trên trục cung vị đối ứng nối ${triadPairText}, ${groupPhrase}, đường công danh nhận thêm thước đo thực tế từ dòng Phi Tứ Hóa nhập / xung`,
          `Mạch Ngã Cung / Tha Cung liên kết với ${triadPairText} quyết định độ chắc tay khi đưa năng lực Quan Lộc ra đối ứng thị trường`,
          `Đối chiếu qua trục cung vị đối ứng ${triadPairText}, các mũi Phi Tứ Hóa nhập / xung chỉ rõ khâu cần dồn công để vững vị thế`,
        ],
        'tai-dien': [
          `Đối ứng cùng ${triadPairText}, mạch Ngã Cung / Tha Cung liên kết kiểm chứng dòng khí Phi Tứ Hóa nhập / xung giữa nguồn thu và nền tích lũy`,
          `Trên trục cung vị đối ứng gồm ${triadPairText}, ${groupPhrase}, dòng tiền Tài Bạch gắn liền với khả năng tụ giữ qua Phi Tứ Hóa nhập / xung`,
          `Mạch Ngã Cung / Tha Cung liên kết với ${triadPairText} soi rõ tốc độ xoay vòng vốn và ngưỡng giữ an toàn trước các mũi Phi Hóa`,
          `Qua trục cung vị đối ứng ${triadPairText}, tương tác Phi Tứ Hóa nhập / xung phân định rõ phần tài sản tự chủ với nguồn lực ngoại ứng`,
        ],
        'tinh-cam': [
          `Liên hệ với ${triadPairText}, mạch Ngã Cung / Tha Cung liên kết soi rõ độ ăn khớp giữa kỳ vọng bản thân và đối tác qua Phi Tứ Hóa nhập / xung`,
          `Trên trục cung vị đối ứng gồm ${triadPairText}, ${groupPhrase}, đời sống tình cảm chịu tác động trực tiếp từ chiều Phi Tứ Hóa nhập / xung`,
          `Mạch Ngã Cung / Tha Cung liên kết qua ${triadPairText} đặt rõ tương quan giữa tinh thần nội tại và ứng xử Tha Cung nơi Phu Thê`,
          `Đối ứng cùng ${triadPairText}, trục cung vị đối ứng làm lộ rõ điểm tụ tình và điểm dễ phát sinh hiểu lầm qua Phi Tứ Hóa nhập / xung`,
        ],
        'theo-nam': [
          `Trên trục cung vị đối ứng quanh cung vận gồm ${triadPairText}, mạch Ngã Cung / Tha Cung liên kết đo biên độ kích hoạt của Phi Tứ Hóa nhập / xung`,
          `Qua trục cung vị đối ứng ${triadPairText}, ${groupPhrase}, biến số của năm dồn vào những cung đón trực tiếp mũi Phi Tứ Hóa nhập / xung`,
          `Mạch Ngã Cung / Tha Cung liên kết với ${triadPairText} làm rõ các mảng liên đới chịu kéo động khi Phi Tứ Hóa nhập / xung trong năm`,
          `Đối ứng cùng ${triadPairText}, trục cung vị đối ứng xác định rõ cung giữ thế chủ động và cung cần phòng thủ trước Phi Tứ Hóa nhập / xung`,
        ],
      };
      out.push(ensureSentence(bpAxisFrames[id][v]!));
    } else if (t1) {
      out.push(
        ensureSentence(
          `Trên trục cung vị đối ứng, ${describeSnapshotCompact(t1, silo)} nối thêm mạch Ngã Cung / Tha Cung liên kết qua các mũi Phi Tứ Hóa nhập / xung`,
        ),
      );
    }
    return out;
  }

  const oppHasTrietTuan = Boolean(opp && (opp.tuanTrung || opp.trietLo));
  const oppHasBright = Boolean(
    opp && opp.directMajorStarsVi.some((s) => /\((?:Miếu|Vượng)/i.test(s)),
  );

  if (opp) {
    if (primaryVcd) {
      out.push(
        ensureSentence(
          `Vì ${primary.palaceName} Vô Chính Diệu, đối cung ${oppText} dẫn sắc chủ đạo trên Tam Phương Tứ Chính`,
        ),
      );
    } else if (oppVcd) {
      const oppHasVcdWord = /Vô Chính Diệu/i.test(oppText);
      const oppLabel = oppHasVcdWord ? oppText : `${oppText} Vô Chính Diệu`;
      const oppVcdLine =
        opp.palaceName === 'Phúc Đức' || opp.palaceName === 'Tài Bạch' || opp.palaceName === 'Điền Trạch' || id === 'tai-dien'
          ? `Đối cung ${oppLabel} không xung gắt, nhường quyền chủ đạo cho ${primary.palaceName}`
          : `Đối cung ${oppLabel} dịu lực xung, để ${primary.palaceName} tự giữ nhịp chủ động`;
      out.push(ensureSentence(oppVcdLine));
    } else if (oppHasTrietTuan) {
      const oppMark =
        opp.tuanTrung && opp.trietLo
          ? 'Tuần – Triệt'
          : opp.trietLo
            ? 'Triệt Lộ'
            : 'Tuần Trung';
      const trietTuanOppFrames = [
        `Đối cung ${oppText} có ${oppMark} án ngữ, giảm độ gắt xung chiếu về ${primary.palaceName}`,
        `Đối cung ${oppText} gặp ${oppMark} hãm bớt lực va đập chiếu sang ${primary.palaceName}`,
        `Đối cung ${oppText} có ${oppMark} ghìm lực xung ngoài, giúp ${primary.palaceName} giữ nhịp chắc`,
        `Đối cung ${oppText} nhờ ${oppMark} làm dịu sức ép ngoại cảnh chiếu về ${primary.palaceName}`,
      ];
      out.push(ensureSentence(trietTuanOppFrames[v]!));
    } else if (oppHasBright) {
      const brightOppFrames = [
        `Đối cung ${oppText} đứng thế sáng chiếu thẳng về ${primary.palaceName}`,
        `Đối cung ${oppText} chiếu sáng trực tiếp, tiếp thêm sức mở cho ${primary.palaceName}`,
        `Từ đối cung, ${oppText} dội lực chiếu sáng rõ nét sang ${primary.palaceName}`,
        `Đối cung ${oppText} sáng lực góp thêm đà đẩy trực diện cho ${primary.palaceName}`,
      ];
      out.push(ensureSentence(brightOppFrames[v]!));
    } else {
      const oppFrames = [
        `Đối cung ${oppText} chiếu thẳng về ${primary.palaceName}, phản ánh mặt đối ngoại lẫn sức ép`,
        `Đối cung ${oppText} tạo lực kéo – đẩy trực diện lên ${primary.palaceName}`,
        `Trên thế xung chiếu, đối cung ${oppText} đặt thêm bài toán thích ứng cho ${primary.palaceName}`,
        `Đối cung ${oppText} bổ sung vế đối ngoại giúp đọc đủ hai mặt của ${primary.palaceName}`,
      ];
      out.push(ensureSentence(oppFrames[v]!));
    }
  }

  let triadSentence = '';
  if (t1 && t2) {
    const triadFramesByDomain: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': [
        `hai cánh tam hợp ${triadPairText} tạo thế chân vạc nâng đỡ trục Mệnh`,
        `hai cánh tam hợp ${triadPairText} giữ thế chân vạc cho Mệnh qua nghề và tài`,
        `cặp tam hợp ${triadPairText} hoàn thiện tam giác Mệnh – Tài – Quan`,
        `hai cánh tam hợp ${triadPairText} làm hậu thuẫn thực tế cho Mệnh`,
      ],
      nghe: [
        `hai cánh tam hợp ${triadPairText} nối khí chất bản thân với nguồn thu và thành quả tài chính`,
        `hai cánh tam hợp ${triadPairText} tiếp thêm lực triển khai cho Quan Lộc`,
        `cặp tam hợp ${triadPairText} quyết định độ bền tay của đường sự nghiệp`,
        `hai cánh tam hợp ${triadPairText} giữ chỗ đứng vững cho đường công danh`,
      ],
      'tai-dien': [
        `hai cánh tam hợp ${triadPairText} nối dòng tiền Tài Bạch với bản lĩnh và nghề nghiệp`,
        `hai cánh tam hợp ${triadPairText} tạo mạch dẫn thu nhập và sức giữ của`,
        `cặp tam hợp ${triadPairText} nâng sức kiếm tiền liền mạch với công việc`,
        `hai cánh tam hợp ${triadPairText} tiếp sức thực chiến giữ nhịp thu – chi`,
      ],
      'tinh-cam': [
        `hai cánh tam hợp ${triadPairText} nối gia đạo với phúc khí và giao tế`,
        `hai cánh tam hợp ${triadPairText} điều tiết tâm thế và ứng xử quanh Phu Thê`,
        `cặp tam hợp ${triadPairText} soi rõ hậu phương tinh thần nâng đỡ lứa đôi`,
        `hai cánh tam hợp ${triadPairText} làm rõ cả chiều sâu nội tâm lẫn ngoại cảnh`,
      ],
      'theo-nam': [
        `hai cánh tam hợp ${triadPairText} kéo thêm nguồn lực vào trục cung hạn`,
        `hai cánh tam hợp ${triadPairText} mở rộng tác động sang các mảng liên đới`,
        `cặp tam hợp ${triadPairText} tiếp sức trực tiếp cho cung nhập hạn`,
        `hai cánh tam hợp ${triadPairText} nối mạch hỗ trợ lẫn thử thách trong năm`,
      ],
    };
    triadSentence = triadFramesByDomain[id][v]!;
  } else if (t1) {
    triadSentence = `cánh tam hợp ${describeSnapshotCompact(t1, silo)} tiếp lực trực tiếp cho trục cung`;
  }

  // Fuse Đối cung + Hai cánh tam hợp into `sentences[0]` so BOTH Tam Hợp wings are NEVER trimmed out!
  if (triadSentence) {
    if (out.length > 0) {
      const oppClean = out[0]!.replace(/[.!?]+$/, '');
      out[0] = ensureSentence(`${oppClean}; ${triadSentence}`);
    } else {
      out.push(ensureSentence(triadSentence.charAt(0).toLocaleUpperCase('vi-VN') + triadSentence.slice(1)));
    }
  }
  return out;
}

function trimInteractionsPreservingAnchors(
  sentences: readonly string[],
  maxWords: number,
): string {
  const cleanSents = sentences.map((s) => ensureSentence(s)).filter(Boolean);
  if (cleanSents.length === 0) return '';
  const anchorRe =
    /(?:Hai cánh tam hợp|Cặp tam hợp|cánh tam hợp|trục cung vị đối ứng|Ngay tại\s+|Nếu\s+[^.]*thì|Song Lộc|Khoa giải|Phản Cung Kỵ|Hồi Đầu Kỵ|Chuyển Kỵ|Tự Hóa Phá Lộc|Tự Hóa Xuất Kỵ|Song Tự Hóa)/i;
  const mustKeep = new Set<number>([0]);
  for (let i = 1; i < cleanSents.length; i++) {
    if (anchorRe.test(cleanSents[i]!)) {
      mustKeep.add(i);
    }
  }
  const chosenIndices = new Set<number>(mustKeep);
  let words = 0;
  for (const idx of chosenIndices) {
    words += countWordsVi(cleanSents[idx]!);
  }
  for (let i = 1; i < cleanSents.length; i++) {
    if (chosenIndices.has(i)) continue;
    const w = countWordsVi(cleanSents[i]!);
    if (words + w > maxWords) break;
    chosenIndices.add(i);
    words += w;
  }
  return [...chosenIndices]
    .sort((a, b) => a - b)
    .map((idx) => cleanSents[idx]!)
    .join(' ');
}

function summarizeAuxRoleHint(
  id: CoreChapterDomain,
  primary: TopicPalaceInput,
  cat: readonly string[],
  sat: readonly string[],
): {
  readonly catHint: string;
  readonly satHint: string;
} {
  const catNames = cat.map(extractBaseStarName);
  const satNames = sat.map(extractBaseStarName);
  const bIdx = primary.branchIndex;
  const isDienTrach = primary.palaceName === 'Điền Trạch';
  const hasAny = (list: readonly string[], targets: readonly string[]): boolean =>
    targets.some((t) => list.includes(t));

  // Dedicated Điền Trạch cát tinh glosses so Điền Trạch NEVER borrows Tài Bạch cashflow/service lines!
  if (isDienTrach && catNames.length > 0 && satNames.length === 0) {
    const dienCatHints: string[] = [];
    const pushDienCat = (phrase: string) => {
      if (phrase && !dienCatHints.includes(phrase) && dienCatHints.length < 2) dienCatHints.push(phrase);
    };
    if (hasAny(catNames, ['Lộc Tồn'])) pushDienCat('giữ chặt nền tài sản cố định và thuận tích góp nhà cửa bền gốc');
    if (hasAny(catNames, ['Thiên Mã'])) pushDienCat('thuận chọn chỗ ở gần trục giao thông hoặc chuyển đổi nơi an cư linh hoạt');
    if (hasAny(catNames, ['Văn Xương', 'Văn Khúc'])) pushDienCat('giữ giấy tờ nhà đất minh bạch, chăm chút nếp nhà tinh tế và có gu thẩm mỹ');
    if (hasAny(catNames, ['Hồng Loan', 'Đào Hoa', 'Thiên Hỷ', 'Thiên Hỉ'])) pushDienCat('chăm chút không gian sống ấm cúng, thẩm mỹ và giữ hòa khí sum vầy trong gia trạch');
    if (hasAny(catNames, ['Thiên Đức', 'Nguyệt Đức'])) pushDienCat('giữ hòa khí gia trạch êm ấm, thuận chọn chốn an cư yên ổn');
    if (hasAny(catNames, ['Long Trì', 'Phượng Các', 'Hoa Cái'])) pushDienCat('chăm chút nơi ở khang trang, sạch đẹp và giàu nề nếp');
    if (hasAny(catNames, ['Thiên Khôi', 'Thiên Việt'])) pushDienCat('dễ gặp người chỉ điểm tốt khi chọn vị trí ở hoặc mua bán nhà đất');
    if (hasAny(catNames, ['Tả Phù', 'Tả Phụ', 'Hữu Bật'])) pushDienCat('dễ có người thân và cộng sự phụ giúp thu xếp chuyện nhà cửa, sửa sang ổn thỏa');
    if (hasAny(catNames, ['Quốc Ấn', 'Đường Phù', 'Thanh Long'])) pushDienCat('giữ sổ đỏ, pháp lý điền sản rành mạch và mang sinh khí hanh thông cho nơi ở');
    if (hasAny(catNames, ['Ân Quang', 'Thiên Quý'])) pushDienCat('giữ tình nghĩa gia trạch ấm áp và dễ nhận phúc ấm nâng đỡ về chốn an cư');
    if (hasAny(catNames, ['Tam Thai', 'Bát Tọa', 'Thiên Quan', 'Thiên Phúc', 'Thai Phụ', 'Phong Cáo'])) {
      pushDienCat('dựng cơ ngơi vững chãi từng bước và giữ nếp sinh hoạt gia đình nề nếp');
    }
    if (hasAny(catNames, ['Giải Thần', 'Thiên Giải', 'Địa Giải'])) pushDienCat('tháo gỡ êm các vướng mắc nhỏ về sửa sang và thủ tục nhà đất');
    return {
      catHint: dienCatHints.length > 0 ? dienCatHints.join(', đồng thời ') : 'giữ hòa khí gia trạch và nền tài sản cố định bền vững',
      satHint: 'tạo va chạm và nhắc giữ chừng mực trước biến động gia trạch',
    };
  }

  // Multi-group Cát/Phụ tinh synthesis (collects up to 2 distinct matched star groups)
  const catHints: string[] = [];
  const pushCat = (phrase: string) => {
    if (phrase && !catHints.includes(phrase) && catHints.length < 2) catHints.push(phrase);
  };

  const hasLocTon = catNames.includes('Lộc Tồn');
  const hasThienMa = catNames.includes('Thiên Mã');
  const hasXuong = catNames.includes('Văn Xương');
  const hasKhuc = catNames.includes('Văn Khúc');

  if (hasLocTon && hasThienMa) {
    const locMaByDomain: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': ['tạo đà xoay xở linh hoạt cùng nền tích lũy tự chủ', 'nối sức năng động với khả năng giữ gốc bản mệnh'],
      nghe: ['mở nhịp công việc gắn dịch chuyển và tạo giá trị đo đếm được', 'ghép sức bật triển khai với nguồn đãi ngộ vững tay'],
      'tai-dien': ['kích hoạt dòng vốn lưu thông song hành nền dự trữ ổn định', 'tạo vòng quay tài chính linh hoạt mà vẫn giữ gốc tích sản'],
      'tinh-cam': ['mang lại sự chủ động vật chất và nhịp đồng hành năng động', 'củng cố nền sinh kế thực tế cho nếp sống gia đạo'],
      'theo-nam': ['đẩy nhanh tốc độ dịch chuyển cùng cơ hội mở rộng nguồn lực trong hạn', 'mở dư địa xoay chuyển linh hoạt trên trục hành động năm nay'],
    };
    const pool = locMaByDomain[id];
    pushCat(pool[bIdx % pool.length]!);
  } else if (hasLocTon) {
    const locByDomain: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': ['giữ nền tích lũy chắc tay và thái độ thận trọng', 'củng cố thế tự chủ ổn định trước biến động'],
      nghe: ['củng cố độ bền nghề nghiệp và nền đãi ngộ chắc chắn', 'tạo độ tin cậy vững vàng trong lộ trình chuyên môn'],
      'tai-dien': ['giữ gốc tài sản và hạn chế thất thoát dòng tiền', 'tăng độ bền tích lũy cho lớp tài sản nền'],
      'tinh-cam': ['tăng độ vững vàng thực tế cho nền sinh hoạt gia đạo', 'tạo cảm giác an tâm và chừng mực trong cam kết chung'],
      'theo-nam': ['giữ biên an toàn nguồn lực trong chu kỳ hạn hiện hành', 'tạo lớp đệm ổn định cho các quyết định trọng tâm trong năm'],
    };
    const pool = locByDomain[id];
    pushCat(pool[bIdx % pool.length]!);
  } else if (hasThienMa) {
    const maByDomain: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': ['tạo sức thích nghi nhanh và biên độ bứt phá chủ động', 'thêm độ cơ động khi xử lý bối cảnh đổi mới'],
      nghe: ['mở biên độ công tác, kết nối liên vùng và nhịp chuyển đổi nghề', 'tăng sức bật triển khai các đầu việc đòi hỏi di chuyển'],
      'tai-dien': ['tạo dòng thu linh hoạt gắn với dịch chuyển hoặc giao thương', 'mở hướng xoay vòng vốn nhanh theo nhịp thị trường'],
      'tinh-cam': ['thêm sắc thái cởi mở và nhiều trải nghiệm đồng hành bên ngoài', 'giữ nhịp giao tiếp năng động, tránh lối mòn tù túng'],
      'theo-nam': ['tăng nhịp dịch chuyển, đổi mới bối cảnh và tốc độ xử lý việc năm', 'thúc đẩy bước chuyển trạng thái nhanh trong chu kỳ hạn'],
    };
    const pool = maByDomain[id];
    pushCat(pool[bIdx % pool.length]!);
  }

  if (hasXuong && hasKhuc) {
    const xkByDomain: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': ['kết hợp tư duy hệ thống với độ tinh tế trong diễn đạt', 'nâng chiều sâu tri thức cùng sắc thái ứng xử uyển chuyển'],
      nghe: ['củng cố chuẩn mực chuyên môn, kỹ năng biên soạn và sức thuyết phục', 'nâng uy tín học thuật song hành khả năng trình bày rõ ràng'],
      'tai-dien': ['hỗ trợ quản trị hồ sơ minh bạch và khai thác tri thức sinh tài', 'giúp đọc kỹ chi tiết hợp đồng và tối ưu giá trị chất xám'],
      'tinh-cam': ['tạo độ tinh tế trong đối thoại và nét đồng điệu tinh thần', 'làm mềm nhịp giao tiếp bằng sự lắng nghe khéo léo'],
      'theo-nam': ['hỗ trợ hoàn thiện hồ sơ, học hỏi kỹ năng mới trong chu kỳ hạn', 'giúp xử lý tình huống phát sinh bằng trao đổi mạch lạc'],
    };
    const pool = xkByDomain[id];
    pushCat(pool[bIdx % pool.length]!);
  } else if (hasXuong) {
    const xByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'rèn tư duy mạch lạc, khả năng tổng hợp và chuẩn mực trình bày',
      nghe: 'nâng chuẩn lập luận chuyên môn, văn bản và uy tín đào tạo',
      'tai-dien': 'tăng độ minh bạch khi đối chiếu sổ sách, điều khoản và chứng từ',
      'tinh-cam': 'tạo lối trao đổi rõ ràng, có lễ độ và chiều sâu hiểu biết',
      'theo-nam': 'hỗ trợ rà soát thủ tục, học thuật và lập kế hoạch có trật tự',
    };
    pushCat(xByDomain[id]);
  } else if (hasKhuc) {
    const kByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'vun đắp khiếu thẩm mỹ, sự nhạy bén ngôn từ và khả năng cảm nhận',
      nghe: 'tăng sức thuyết phục trong giao tiếp và cách xử lý bài toán mềm',
      'tai-dien': 'mở thêm nguồn giá trị từ năng khiếu sáng tạo và đàm phán khéo',
      'tinh-cam': 'giữ sự mềm mại trong cách trò chuyện và độ nhạy cảm xúc',
      'theo-nam': 'giúp linh hoạt ứng biến và tháo gỡ vướng mắc bằng đối thoại uyển chuyển',
    };
    pushCat(kByDomain[id]);
  }

  if (hasAny(catNames, ['Thiên Khôi', 'Thiên Việt'])) {
    const kvByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'mở duyên gặp người dẫn đường và bệ phóng trưởng thành đúng lúc',
      nghe: 'tạo cơ hội được cấp trên hoặc quý nhân tin cậy trao trọng trách',
      'tai-dien': 'gặp kênh giới thiệu tin cậy giúp mở nguồn thu sạch và bền',
      'tinh-cam': 'có người thiện chí kết nối hoặc đứng ra hòa giải khi cần thiết',
      'theo-nam': 'đón thêm sự nâng đỡ từ bậc tiền bối hay đối tác có uy tín trong năm',
    };
    pushCat(kvByDomain[id]);
  }
  if (hasAny(catNames, ['Tả Phù', 'Tả Phụ', 'Hữu Bật'])) {
    const thByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tăng khả năng phối hợp tập thể và thu hút bạn đồng hành tin cậy',
      nghe: 'củng cố đội ngũ cộng sự và mở rộng sức điều phối công việc',
      'tai-dien': 'tạo lực hỗ trợ từ cộng tác và nguồn lực liên kết bên ngoài',
      'tinh-cam': 'nhắc giữ ranh giới rõ giữa mạng lưới bạn bè với chuyện riêng tư gia đạo',
      'theo-nam': 'bổ sung lực phối hợp từ đồng sự giúp chia tải đầu việc năm nay',
    };
    pushCat(thByDomain[id]);
  }
  if (hasAny(catNames, ['Hồng Loan', 'Đào Hoa', 'Thiên Hỷ', 'Thiên Hỉ'])) {
    const dhhByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tăng nét duyên giao tế, sức hút tự nhiên và tinh thần lạc quan',
      nghe: 'tạo thiện cảm trong đối ngoại, truyền thông và gắn kết khách hàng',
      'tai-dien': 'mở duyên tài lộc qua dịch vụ khéo léo và mạng lưới thiện cảm',
      'tinh-cam': 'nuôi dưỡng tình cảm ấm áp, tin vui sum vầy và sự chăm chút gia đạo',
      'theo-nam': 'mang lại sinh khí vui tươi, dễ đón tin mừng và thiện duyên hợp tác',
    };
    pushCat(dhhByDomain[id]);
  }
  if (hasAny(catNames, ['Long Trì', 'Phượng Các', 'Hoa Cái'])) {
    const lpcByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tô đậm phong thái thanh lịch, gu thẩm mỹ riêng và nề nếp chỉn chu',
      nghe: 'hỗ trợ các việc đòi hỏi tinh xảo, hình ảnh đẹp và bản sắc chuyên môn',
      'tai-dien': 'tạo duyên chăm chút nhà cửa khang trang và tài sản có giá trị bền',
      'tinh-cam': 'đề cao sự lịch thiệp, tôn trọng và không gian sống tươm tất',
      'theo-nam': 'thuận chỉnh trang chỗ ở, hình ảnh cá nhân và môi trường làm việc',
    };
    pushCat(lpcByDomain[id]);
  }
  if (hasAny(catNames, ['Ân Quang', 'Thiên Quý'])) {
    const qqByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'bồi đắp cốt cách trọng tình nghĩa và dễ nhận sự tin cậy tự nhiên',
      nghe: 'giúp công sức tận tâm được ghi nhận và có người nâng đỡ đúng lúc',
      'tai-dien': 'giữ nguồn lợi bền bỉ nhờ chữ tín và sự tử tế trong giao ước',
      'tinh-cam': 'tăng ân tình gắn bó, biết nhường nhịn và nâng đỡ nhau lúc thử thách',
      'theo-nam': 'mang lại quý nhân thiện tâm giúp giải tỏa áp lực vào thời điểm cần thiết',
    };
    pushCat(qqByDomain[id]);
  }
  if (hasAny(catNames, ['Thiên Đức', 'Nguyệt Đức'])) {
    const tdByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'giữ tâm thế hiền hòa, giảm bớt xung đột và tụ phúc lành tự nhiên',
      nghe: 'giúp xử lý va chạm tập thể êm đẹp bằng thái độ xây dựng ôn hòa',
      'tai-dien': 'hướng dòng tiền đi theo đường ngay ngắn và tâm thế an ổn',
      'tinh-cam': 'nuôi dưỡng thiện chí, biết nghĩ cho cảm nhận của người thân',
      'theo-nam': 'làm dịu bớt độ gắt của biến động, giúp giữ hòa khí trong năm',
    };
    pushCat(tdByDomain[id]);
  }
  if (hasAny(catNames, ['Thiên Quan', 'Thiên Phúc'])) {
    const qpByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tăng ý thức bổn phận, tính điềm đạm và khả năng vượt khó nhẹ nhàng',
      nghe: 'củng cố tinh thần trách nhiệm công vụ và giải pháp ôn hòa bền vững',
      'tai-dien': 'giữ sự an tâm trong thu chi và khả năng xoay sở kịp lúc khi cần',
      'tinh-cam': 'tăng sự bao dung, giữ lời hứa và tinh thần lo liệu cho gia đạo',
      'theo-nam': 'hỗ trợ gặp may mắn nhẹ nhàng khi giữ đúng bổn phận và chuẩn mực',
    };
    pushCat(qpByDomain[id]);
  }
  if (hasAny(catNames, ['Tam Thai', 'Bát Tọa'])) {
    const ttByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'giữ phong độ điềm tĩnh, tiến từng bước vững chắc và tự trọng',
      nghe: 'thuận xây dựng lộ trình thứ bậc rõ ràng và ổn định cục diện lâu dài',
      'tai-dien': 'củng cố thói quen tích lũy đều đặn và thu xếp đời sống tươm tất',
      'tinh-cam': 'hướng về mái ấm nề nếp, trật tự và sự gắn bó chừng mực',
      'theo-nam': 'giúp giữ nhịp độ ổn định và từng bước củng cố vị thế trong năm',
    };
    pushCat(ttByDomain[id]);
  }
  if (hasAny(catNames, ['Thai Phụ', 'Phong Cáo'])) {
    const tcByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'thúc đẩy khát vọng rèn chuyên môn để được ghi nhận danh phận rõ ràng',
      nghe: 'thuận thi cử, chứng chỉ, hồ sơ thăng tiến và vai trò đại diện uy tín',
      'tai-dien': 'gắn thu nhập với uy tín danh hiệu và các cam kết công nhận chính thức',
      'tinh-cam': 'coi trọng sự danh chính ngôn thuận và niềm tự hào chung của gia đình',
      'theo-nam': 'mở cơ hội hoàn tất bằng cấp, chứng nhận hoặc bước ghi nhận thành tích',
    };
    pushCat(tcByDomain[id]);
  }
  if (hasAny(catNames, ['Quốc Ấn', 'Đường Phù', 'Thanh Long'])) {
    const aplByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tăng khí chất ngay ngắn, trọng chữ tín pháp lý và tâm thế hanh thông',
      nghe: 'thuận ký kết văn bản, thủ tục hành chính và đón tin khởi sắc công việc',
      'tai-dien': 'chú trọng giấy tờ sở hữu nhà đất minh bạch và dòng tiền hanh thông',
      'tinh-cam': 'hướng tới cam kết rõ ràng, nề nếp gia phong và sinh khí vui vẻ',
      'theo-nam': 'hỗ trợ thông suốt giấy tờ, thủ tục và khởi phát cơ hội mới trong năm',
    };
    pushCat(aplByDomain[id]);
  }
  if (hasAny(catNames, ['Giải Thần', 'Thiên Giải', 'Địa Giải'])) {
    const gByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tăng khả năng tự tháo gỡ nút thắt và giữ bình tĩnh trước rối ren',
      nghe: 'giúp gỡ vướng hồ sơ, hòa giải bất đồng và thu dọn trở ngại hậu cần',
      'tai-dien': 'hỗ trợ cơ cấu lại khoản chi kịp thời và ổn định chuyện chỗ ở',
      'tinh-cam': 'làm dịu hiểu lầm bằng thái độ giảng hòa và chăm lo thiết thực',
      'theo-nam': 'giảm nhẹ va đập và tháo gỡ vướng mắc phát sinh trong năm',
    };
    pushCat(gByDomain[id]);
  }

  // Multi-group Sát / Biến động tinh synthesis (collects up to 2 distinct matched star groups)
  const satHints: string[] = [];
  const pushSat = (phrase: string) => {
    if (phrase && !satHints.includes(phrase) && satHints.length < 2) satHints.push(phrase);
  };

  if (hasAny(satNames, ['Địa Không', 'Địa Kiếp'])) {
    const kkByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tạo biên độ biến động bất ngờ đòi hỏi giữ trục tỉnh táo',
      nghe: 'dễ kéo theo ngã rẽ công việc đột ngột nếu thiếu kế hoạch dự phòng',
      'tai-dien': 'tạo biên độ hao hụt mạnh nếu đầu tư mạo hiểm thiếu lớp phòng vệ',
      'tinh-cam': 'dễ tạo khoảng trống cảm xúc hoặc biến cố bất ngờ nếu thiếu sẻ chia',
      'theo-nam': 'gây nhiễu mạnh bất chợt nên cần chừa sẵn phương án ứng biến',
    };
    pushSat(kkByDomain[id]);
  }
  if (hasAny(satNames, ['Hỏa Tinh', 'Linh Tinh'])) {
    const hlByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'đẩy xung lực gấp gáp, dễ nóng nảy khi gặp cản trở',
      nghe: 'tạo sức ép tiến độ gấp rút, dễ đốt cháy giai đoạn nếu thiếu kiểm soát',
      'tai-dien': 'kích hoạt tâm lý xuất vốn vội, cần giữ tĩnh tâm trước quyết định lớn',
      'tinh-cam': 'dễ làm bật tranh luận nóng nếu đôi bên không kịp hạ giọng',
      'theo-nam': 'đẩy nhịp biến động tăng tốc đột ngột trong các tháng cao điểm',
    };
    pushSat(hlByDomain[id]);
  }
  if (hasAny(satNames, ['Kình Dương', 'Đà La'])) {
    const kdByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tạo sức cản trực diện hoặc độ trì kéo thử thách tính kiên nhẫn',
      nghe: 'gây ma sát cạnh tranh hoặc vướng khâu phê duyệt kéo dài',
      'tai-dien': 'tạo điểm vướng giấy tờ hoặc sức ép tranh chấp quyền lợi tài sản',
      'tinh-cam': 'dễ làm cứng cách góp ý hoặc kéo dài khoảng lặng sau bất đồng',
      'theo-nam': 'tạo lực cản cục bộ buộc phải xử lý dứt điểm từng nút thắt',
    };
    pushSat(kdByDomain[id]);
  }
  if (satNames.includes('Thiên Hình')) {
    const thSatByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'đặt yêu cầu kỷ luật khắt khe và chuẩn mực rạch ròi',
      nghe: 'đòi hỏi tuân thủ chặt quy trình, hợp đồng và ranh giới pháp lý',
      'tai-dien': 'nhắc kiểm tra kỹ điều khoản sở hữu và nghĩa vụ tài chính',
      'tinh-cam': 'dễ tạo cảm giác khắt khe nếu đặt nguyên tắc nặng hơn sự cảm thông',
      'theo-nam': 'nhắc giữ chuẩn mực giấy tờ và cam kết minh bạch suốt chu kỳ',
    };
    pushSat(thSatByDomain[id]);
  }
  if (satNames.includes('Đẩu Quân')) {
    const dqByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tạo nét giữ kẽ, cầu toàn và tự đặt tiêu chuẩn kiểm soát rất chặt',
      nghe: 'đòi hỏi sự tỉ mỉ và kỷ luật cao nên dễ khắt khe với kết quả làm vội',
      'tai-dien': 'thiên về tính toán thu chi chặt chẽ và cân nhắc kỹ trước khi xuất tiền',
      'tinh-cam': 'tạo tính giữ kẽ, cầu toàn và kén chọn chuẩn mực trong gắn bó',
      'theo-nam': 'nhắc rà soát chi tiết kỹ lưỡng và giữ giới hạn rõ trước cam kết mới',
    };
    pushSat(dqByDomain[id]);
  }
  if (hasAny(satNames, ['Cô Thần', 'Quả Tú'])) {
    const cqByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'đề cao tính tự lập và giữ khoảng không gian riêng tư kín đáo',
      nghe: 'hợp làm chuyên môn độc lập nhưng nhắc chủ động phối hợp đội ngũ',
      'tai-dien': 'giữ tiền kín kẽ và thiên về phòng thủ an toàn lâu dài',
      'tinh-cam': 'tạo nét trầm lắng khép kín nên cần chủ động trò chuyện giữ ấm hòa khí',
      'theo-nam': 'khiến tâm thế thiên về tự xoay xở âm thầm, cần tránh tự cô lập',
    };
    pushSat(cqByDomain[id]);
  }
  if (hasAny(satNames, ['Tang Môn', 'Bạch Hổ'])) {
    const tbhByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tạo nét lo xa sâu sắc và ý chí tự lực cứng cỏi trước áp lực',
      nghe: 'thích hợp xử lý việc khó cần bản lĩnh nhưng nhắc tránh gánh lo quá sức',
      'tai-dien': 'nhắc giữ tâm lý phòng xa vững vàng và tránh thương lượng quá cứng',
      'tinh-cam': 'dễ giữ nỗi băn khoăn trong lòng hoặc lời góp ý hơi nghiêm nghị',
      'theo-nam': 'tạo áp lực lo toan và đòi hỏi giữ bình tĩnh giải quyết từng việc lớn',
    };
    pushSat(tbhByDomain[id]);
  }
  if (hasAny(satNames, ['Thiên Khốc', 'Thiên Hư'])) {
    const khByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'làm tăng độ nhạy cảm tâm trạng và dễ hụt hẫng khi kỳ vọng chưa tới',
      nghe: 'nhắc kiểm chứng số liệu thực tế thay vì tin vào lời hứa hẹn bề ngoài',
      'tai-dien': 'nhắc rà soát kỹ giá trị thực để tránh hụt thu ngoài dự kiến',
      'tinh-cam': 'dễ chạm tự ái vì lời nói vô tình nên cần chia sẻ thẳng mà nhẹ nhàng',
      'theo-nam': 'nhắc giữ tâm lý vững vàng trước tin đồn hoặc kỳ vọng chậm nhịp',
    };
    pushSat(khByDomain[id]);
  }
  if (hasAny(satNames, ['Thiên Riêu', 'Thiên Diêu'])) {
    const trByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'khơi cảm xúc nhạy bén nhưng dễ phân tâm nếu thiếu điểm tựa lý trí',
      nghe: 'nhắc giữ ranh giới công tư rành mạch giữa sức hút sáng tạo và kỷ luật',
      'tai-dien': 'nhắc đặt ngân sách rõ ràng để tránh chi tiêu theo cảm hứng nhất thời',
      'tinh-cam': 'tạo sức hút lãng mạn mạnh song đòi hỏi sự chung thủy và minh bạch',
      'theo-nam': 'nhắc tỉnh táo trước lời mời cảm tính để tránh vướng thị phi không đáng',
    };
    pushSat(trByDomain[id]);
  }
  if (hasAny(satNames, ['Đại Hao', 'Tiểu Hao'])) {
    const haoByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tạo nhịp sống thoáng tay, thích đổi mới nên dễ tản bớt sức tập trung',
      nghe: 'hợp xoay vòng đầu việc nhanh nhưng nhắc tránh phân tán nguồn lực',
      'tai-dien': 'làm dòng tiền vào ra nhanh và dễ phát sinh khoản chi lặt vặt lẫn khoản lớn',
      'tinh-cam': 'gợi tính hào phóng trong chi tiêu chung nên cần thống nhất ngân sách rõ',
      'theo-nam': 'báo hiệu phát sinh chi phí xoay vòng hoặc mua sắm cần kiểm soát hạn mức',
    };
    pushSat(haoByDomain[id]);
  }
  if (satNames.includes('Phá Toái')) {
    const ptByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'tạo tính thẳng thắn bộc trực, dễ đổi nhịp giữa chừng nếu thiếu kiên trì',
      nghe: 'hay phản biện thẳng chỗ bất cập quy trình nhưng nhắc giữ uyển chuyển',
      'tai-dien': 'dễ phát sinh khoản chi lặt vặt làm phân tán tích lũy nếu không gom gọn',
      'tinh-cam': 'nhắc tiết chế lời nói quá thẳng để tránh gợn sóng nhỏ trong nhà',
      'theo-nam': 'nhắc bám sát kế hoạch đã chốt thay vì bỏ ngang khi gặp trục trặc nhỏ',
    };
    pushSat(ptByDomain[id]);
  }
  if (hasAny(satNames, ['Kiếp Sát', 'Phục Binh', 'Lưu Hà', 'Thiên Không', 'Tuế Phá'])) {
    const bdkByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'đẩy phản ứng lanh lẹ, sắc sảo nhưng nhắc tránh nóng vội hay thay đổi mục tiêu',
      nghe: 'nhắc đọc kỹ điều khoản văn bản, kín kẽ kế hoạch và góp ý mang tính xây dựng',
      'tai-dien': 'nhắc dè dặt với giao dịch gấp gáp và kiểm chứng kỹ thỏa thuận thanh toán',
      'tinh-cam': 'nhắc tránh im lặng nghi ngờ hoặc nói nhanh hơn nghĩ lúc đang căng thẳng',
      'theo-nam': 'nhắc cẩn trọng lời ăn tiếng nói, văn bản và cạnh tranh ngầm trong năm',
    };
    pushSat(bdkByDomain[id]);
  }

  const catHint =
    catHints.length > 0
      ? catHints.join(', đồng thời ')
      : 'tạo thêm điểm tựa ổn định cho thế cung';
  const satHint =
    satHints.length > 0
      ? satHints.join(', đồng thời ')
      : 'nhắc giữ kỷ luật an toàn';
  return { catHint, satHint };
}

const SAT_CO_DAM_SEPARATE_SET: ReadonlySet<string> = new Set([
  ...PURE_SAT_BAI_PHU_TINH_SET,
  'Đào Hoa',
]);

const SAT_CO_DAM_GLOSS_BY_STAR_VI: Readonly<Record<string, Readonly<Record<CoreChapterDomain, string>>>> = {
  'Quả Tú': {
    'ban-than': 'tâm tính khép kín, hay giữ suy nghĩ trong lòng và ngại chia sẻ với người ngoài',
    nghe: 'thiên về làm độc lập, ngại phụ thuộc tập thể nên dễ thấy đơn độc khi gánh việc lớn',
    'tai-dien': 'giữ của rất chặt, kín tiếng chuyện tiền bạc và ít chịu san sẻ tài sản',
    'tinh-cam': 'dễ giữ khoảng cách lạnh trong gia đạo, ít bộc lộ cảm xúc khiến nửa kia khó đoán',
    'theo-nam': 'dễ thấy thu mình, ít muốn giao du ồn ào và hay tự gánh lo một mình trong năm',
  },
  'Cô Thần': {
    'ban-than': 'độc lập cao độ nhưng dễ thấy lạc nhịp giữa đám đông vì tính tự trọng kén bạn',
    nghe: 'ưa tự làm theo chuẩn riêng, khó nhường bước khi làm việc nhóm đông người',
    'tai-dien': 'thiên về giữ riêng phần tích lũy, ít thích chung vốn làm ăn với người ngoài',
    'tinh-cam': 'coi trọng khoảng trời riêng quá mức, dễ tạo khoảng trống lạnh nhạt nếu thiếu hỏi han',
    'theo-nam': 'gợi tâm thế tách khỏi đám đông để tự lo việc riêng trong chu kỳ hạn',
  },
  'Thiên Riêu': {
    'ban-than': 'cảm xúc nhạy và nhiều mộng tưởng, dễ sa vào chuyện tình cảm hay sở thích gây phân tâm',
    nghe: 'dễ bị cuốn theo lời mời hào nhoáng hoặc vướng thị phi công tư nếu thiếu ranh giới rõ',
    'tai-dien': 'dễ vung tay chi tiêu theo cảm hứng, thú vui riêng làm hao hụt tiền tích lũy',
    'tinh-cam': 'sức hút tình cảm mạnh nhưng dễ nảy sinh ghen tuông hoặc rung động ngoài luồng nếu thiếu chừng mực',
    'theo-nam': 'dễ gặp lời mời cảm tính hoặc chuyện thị phi ngoài ý muốn nếu không giữ tỉnh táo',
  },
  'Thiên Diêu': {
    'ban-than': 'cảm xúc nhạy và nhiều mộng tưởng, dễ sa vào chuyện tình cảm gây phân tâm',
    nghe: 'dễ vướng chuyện công tư lẫn lộn hoặc lời mời thiếu thực chất',
    'tai-dien': 'dễ chi tiền theo hứng thú nhất thời làm mỏng phần giữ của',
    'tinh-cam': 'đậm nét đào hoa nhưng dễ sinh nghi kỵ hoặc rắc rối tình cảm nếu thiếu minh bạch',
    'theo-nam': 'nhắc giữ tỉnh táo trước lời mời cảm tính để tránh thị phi trong năm',
  },
  'Đào Hoa': {
    'ban-than': 'có sức hút tự nhiên nhưng dễ bận lòng chuyện tình cảm và phân tán sự tập trung',
    nghe: 'dễ được chú ý trong giao tiếp nhưng cần giữ chừng mực để không vướng lời ra tiếng vào nơi làm việc',
    'tai-dien': 'dễ tốn tiền cho giao tế, hình thức hoặc chuyện tình cảm nếu không giữ kế hoạch chi rõ',
    'tinh-cam': 'tình duyên nhiều sức hút nhưng dễ gặp cám dỗ bên ngoài, đòi hỏi sự chung thủy và rành mạch',
    'theo-nam': 'dễ phát sinh nhân duyên bất ngờ hoặc chuyện tốn tâm sức về tình cảm trong năm',
  },
  'Thiên Hình': {
    'ban-than': 'tính thẳng, cứng rắn và hay tự khắt khe, dễ va chạm khẩu thiệt hoặc giấy tờ nếu thiếu mềm mỏng',
    nghe: 'áp lực kỷ luật, sổ sách và tranh cãi quy định dễ kéo căng không khí công việc',
    'tai-dien': 'dễ vướng tranh chấp điều khoản, phạt vi phạm hoặc rắc rối giấy tờ nhà đất',
    'tinh-cam': 'lời nói thẳng gắt dễ làm tổn thương nhau khi hai bên bất đồng chuyện nhỏ',
    'theo-nam': 'dễ va chạm giấy tờ, quy định hoặc tranh cãi thẳng mặt trong chu kỳ hạn',
  },
  'Tang Môn': {
    'ban-than': 'hay mang nỗi lo âm ỉ, dễ nghĩ ngợi nặng nề về chuyện gia đình và việc chưa tới',
    nghe: 'dễ thấy mỏi mệt tinh thần khi gánh việc kéo dài mà thiếu người sẻ chia',
    'tai-dien': 'hay phải lo toan khoản chi đột xuất cho việc nhà hoặc người thân',
    'tinh-cam': 'nỗi lo ngầm dễ làm không khí gia đạo trầm lắng nếu hai người ít tâm sự',
    'theo-nam': 'dễ bận tâm chuyện gia đình, tinh thần dễ nặng lòng nên cần giữ nếp nghỉ đều',
  },
  'Kình Dương': {
    'ban-than': 'tính nóng và quyết liệt, dễ hành động bốc đồng dẫn tới va chạm trực diện',
    nghe: 'dễ đụng độ gay gắt với cấp trên hay đồng nghiệp vì tính thẳng không chịu nhún',
    'tai-dien': 'dễ hao tiền vì quyết định nóng vội hoặc tranh chấp lợi ích, đất cát bất ngờ',
    'tinh-cam': 'dễ bùng tranh cãi lớn tiếng khi cái tôi hai bên cùng dâng cao',
    'theo-nam': 'dễ gây va chạm mạnh, cần kìm nóng nảy và tránh đối đầu trực diện',
  },
  'Đà La': {
    'ban-than': 'hay chần chừ, để bụng lâu và dễ tự mắc kẹt trong chuyện cũ chưa dứt',
    nghe: 'tiến độ việc dễ bị dây dưa, vướng thủ tục kéo dài hoặc cạnh tranh âm thầm',
    'tai-dien': 'tiền bạc hay bị chậm thu, kẹt vốn hoặc vướng rắc rối giấy tờ kéo dài',
    'tinh-cam': 'dễ giữ ấm ức trong lòng không nói ra, khiến hiểu lầm âm ỉ khó gỡ',
    'theo-nam': 'dễ gặp chuyện dây dưa kéo dài, càng nóng ruột gỡ vội càng dễ rối thêm',
  },
  'Hỏa Tinh': {
    'ban-than': 'dễ bốc hỏa, vội vàng chốt việc lúc nóng ruột rồi lại phải sửa về sau',
    nghe: 'nhịp việc hay phát sinh sự cố gấp, dễ nổi nóng làm hỏng khâu phối hợp',
    'tai-dien': 'dễ phát sinh khoản chi gấp hoặc hao hụt vì xuống tiền quá vội',
    'tinh-cam': 'dễ tranh cãi bộc phát vì một câu nói thiếu kiềm chế lúc mệt mỏi',
    'theo-nam': 'dễ xuất hiện biến cố bất ngờ đòi hỏi xử lý gấp nhưng chớ quyết trong cơn nóng',
  },
  'Linh Tinh': {
    'ban-than': 'hay âm thầm bồn chồn, sốt ruột bên trong dù bề ngoài vẫn tỏ ra điềm tĩnh',
    nghe: 'áp lực ngầm kéo dài dễ làm tâm lý căng thẳng và muốn đổi hướng đột ngột',
    'tai-dien': 'hay lo lắng bất an về tiền bạc, dễ sốt ruột phá vỡ kế hoạch giữ vốn',
    'tinh-cam': 'dễ tích tụ bực bội âm thầm rồi bất ngờ bùng ra khi giọt nước tràn ly',
    'theo-nam': 'tạo áp lực ngầm và nỗi sốt ruột kéo dài nếu không chia nhỏ việc để giải tỏa',
  },
  'Địa Không': {
    'ban-than': 'suy nghĩ khác số đông nhưng dễ rơi vào cảnh hụt hẫng khi thực tế khác kỳ vọng',
    nghe: 'kế hoạch công việc dễ đột ngột đổi chiều hoặc hụt nguồn lực giữa chừng',
    'tai-dien': 'dễ thất thoát tiền bất ngờ hoặc hụt vốn nếu đặt cược vào kèo thiếu chắc chắn',
    'tinh-cam': 'dễ có cảm giác trống trải hoặc xa cách đột ngột nếu thiếu chăm chút đời thường',
    'theo-nam': 'dễ gặp khoản hụt bất ngờ hoặc kế hoạch lỡ nhịp giữa năm, chớ đánh cược lớn',
  },
  'Địa Kiếp': {
    'ban-than': 'hay gặp bước ngoặt cắt ngang buộc phải tự đứng dậy làm lại từ đầu',
    nghe: 'dễ chịu biến động bất ngờ từ môi trường làm việc hoặc bị cắt ngang dự định',
    'tai-dien': 'dễ hao tài mạnh tay hoặc tốn khoản lớn đột xuất làm mỏng hẳn quỹ dự phòng',
    'tinh-cam': 'dễ gặp sóng gió bất ngờ thử thách lòng tin giữa hai người',
    'theo-nam': 'dễ phát sinh hao tổn đột xuất trong năm, cần giữ chặt tiền gốc và tránh mạo hiểm',
  },
  'Thiên Hư': {
    'ban-than': 'dễ thấy hụt hơi, thiếu tự tin ngầm hoặc lo xa quá mức trước việc mới',
    nghe: 'dễ gặp lời hứa hẹn suông, công sức bỏ ra nhiều mà thành quả đến chậm hơn dự tính',
    'tai-dien': 'dễ kỳ vọng thu nhập cao hơn thực tế hoặc tốn tiền vào việc không ra kết quả',
    'tinh-cam': 'dễ mang nỗi tủi thân âm thầm nếu lời hứa trong nhà không đi đôi với việc làm',
    'theo-nam': 'dễ gặp chuyện hứa hão hoặc hụt nhịp kỳ vọng nếu không bám sát thực tế',
  },
  'Đẩu Quân': {
    'ban-than': 'tính kỹ lưỡng đến mức khắt khe, khó hài lòng và hay tự bó hẹp mình',
    nghe: 'chặt chẽ quy tắc nhưng dễ gây cảm giác cứng nhắc, khó hòa nhịp cùng người thoáng tính',
    'tai-dien': 'tính toán chi li, giữ chặt tiền nhưng đôi khi bỏ lỡ cơ hội vì quá e dè',
    'tinh-cam': 'khó tính và hay soi chi tiết nhỏ khiến bầu không khí gia đạo kém thoải mái',
    'theo-nam': 'nhắc tránh cố chấp giữ một cách làm cứng nhắc khi hoàn cảnh trong năm đã đổi',
  },
  'Kiếp Sát': {
    'ban-than': 'phản ứng nhanh gắt, dễ nóng vội cắt bỏ quan hệ hay kế hoạch khi mất kiên nhẫn',
    nghe: 'dễ vướng cạnh tranh gay gắt hoặc quyết định gấp gáp làm đứt mạch công việc',
    'tai-dien': 'dễ mất tiền oan nếu vội tin lời mời chào gấp mà không xem kỹ giấy tờ',
    'tinh-cam': 'lúc tự ái dễ nói lời cắt đứt nặng nề làm rạn nứt tình cảm',
    'theo-nam': 'dễ gặp chuyện cạnh tranh ngầm hoặc tình huống buộc xử lý gấp trong năm',
  },
  'Phá Toái': {
    'ban-than': 'tính bộc trực, hay chán ngang và dễ đổi ý khi gặp trở ngại nhỏ',
    nghe: 'dễ va chạm vì chê thẳng chỗ dở hoặc bỏ dở việc giữa chừng',
    'tai-dien': 'hay hao lặt vặt nhiều món nhỏ cộng lại làm khó tụ tiền lớn',
    'tinh-cam': 'lời nói thẳng quá dễ tạo vết gợn nhỏ lặp đi lặp lại trong đời sống chung',
    'theo-nam': 'dễ gặp trục trặc vặt làm đứt mạch kế hoạch nếu thiếu kiên trì theo tới cuối',
  },
  'Đại Hao': {
    'ban-than': 'tính thoáng tay, ưa đổi mới nên dễ tản sức và khó giữ nếp đều đặn',
    nghe: 'hay phải xoay vòng nguồn lực mạnh, dễ phân tán sức sang nhiều hướng cùng lúc',
    'tai-dien': 'tiền vào nhanh mà ra cũng mạnh, dễ chi khoản lớn làm mỏng tích lũy',
    'tinh-cam': 'hào phóng nhưng dễ bất đồng chuyện chi tiêu lớn trong gia đạo',
    'theo-nam': 'báo hiệu năm phải chi khoản lớn hoặc xoay tiền mạnh, chớ vung tay quá trán',
  },
  'Tiểu Hao': {
    'ban-than': 'hay phân tâm vào nhiều việc vụn vặt làm hao thời gian và công sức',
    nghe: 'nhiều việc nhỏ phát sinh lẻ tẻ làm loãng sự tập trung vào mũi chính',
    'tai-dien': 'tiền dễ rò rỉ qua vô số khoản chi lặt vặt hằng ngày',
    'tinh-cam': 'hay tốn kém lặt vặt cho sinh hoạt chung, cần bàn bạc rõ tiền nong',
    'theo-nam': 'dễ phát sinh nhiều khoản chi vặt ngoài dự tính xuyên suốt năm',
  },
  'Bạch Hổ': {
    'ban-than': 'bản tính cứng cỏi nhưng dễ mang áp lực nặng nề và vướng chuyện kiện tụng, giấy tờ',
    nghe: 'dễ chịu sức ép tranh chấp, công văn hoặc trách nhiệm nặng vai',
    'tai-dien': 'dễ hao tiền vì giấy tờ pháp lý hoặc chuyện đột xuất khó lường',
    'tinh-cam': 'tính cứng dễ làm gia đạo thiếu mềm mại lúc đôi bên căng thẳng',
    'theo-nam': 'nhắc thận trọng giấy tờ, đi lại và tránh tranh cãi căng thẳng trong năm',
  },
  'Thiên Khốc': {
    'ban-than': 'dễ xúc động, hay nghĩ về chuyện đã qua và chịu sức ép tâm lý nặng',
    nghe: 'dễ gặp giai đoạn khó khăn ban đầu trước khi có tiếng nói vững vàng',
    'tai-dien': 'dễ lo âu chuyện tiền nong hoặc mất công sức nhiều mới thu được thành quả',
    'tinh-cam': 'dễ tủi thân, hay giữ nỗi buồn trong lòng thay vì nói rõ để cùng gỡ',
    'theo-nam': 'dễ có lúc chùng tâm trạng trước trở ngại nhỏ, cần giữ bình tĩnh vượt qua',
  },
  'Phục Binh': {
    'ban-than': 'hay đề phòng người ngoài nhưng cũng dễ vướng chuyện đố kỵ sau lưng',
    nghe: 'dễ gặp cạnh tranh ngầm hoặc điều khoản bất lợi ẩn trong văn bản',
    'tai-dien': 'cần đọc kỹ từng dòng hợp đồng, chớ cả tin lời hứa miệng kẻo chịu thiệt',
    'tinh-cam': 'dễ nảy sinh nghi ngờ âm thầm hoặc chuyện giấu giếm làm giảm tin cậy',
    'theo-nam': 'nhắc kín kẽ kế hoạch và cẩn trọng cạnh tranh ngầm trong năm',
  },
};

const DIEN_TRACH_SAT_GLOSS_BY_STAR_VI: Readonly<Record<string, string>> = {
  'Kình Dương': 'dễ phát sinh sửa sang gấp gáp, va chạm khi chọn chỗ ở hoặc tranh chấp ranh giới đất cát',
  'Đà La': 'chuyện mua bán, sang tên hoặc sửa chữa nhà cửa dễ chậm tiến độ, dây dưa thủ tục',
  'Hỏa Tinh': 'dễ quyết định đổi chỗ ở hay sửa nhà vội vàng, nhắc giữ hòa khí và an toàn sinh hoạt',
  'Linh Tinh': 'hay bận tâm âm thầm về nơi ở và tài sản cố định, dễ sốt ruột muốn thay đổi đột ngột',
  'Địa Không': 'dễ thay đổi chỗ ở bất ngờ hoặc khó giữ tài sản cố định nếu thiếu kế hoạch an cư dài hơi',
  'Địa Kiếp': 'dễ phát sinh hao tổn đột xuất quanh nhà đất, cần rà kỹ pháp lý trước khi cam kết',
  'Thiên Hình': 'cần giữ giấy tờ sở hữu, hợp đồng mua bán và ranh giới đất đai thật chuẩn xác',
  'Tang Môn': 'hay lo toan chuyện sửa sang nhà cửa hoặc bận lòng về nếp sinh hoạt người thân trong nhà',
  'Bạch Hổ': 'nhắc giữ giấy tờ điền sản chặt chẽ, tránh tranh cãi căng thẳng quanh tài sản chung',
  'Đẩu Quân': 'kỹ tính khi chọn nhà và giữ tài sản cố định, dễ khắt khe với nếp sinh hoạt trong nhà',
  'Cô Thần': 'ưa chốn ở yên tĩnh tách biệt, giữ nếp tự chủ cao trong chuyện gia trạch',
  'Quả Tú': 'chuộng không gian sống kín đáo bình lặng, giữ chặt điền sản theo lối phòng thủ',
  'Đại Hao': 'dễ chi khoản lớn cho xây sửa, nâng cấp nhà cửa hoặc chuyển đổi tài sản cố định',
  'Tiểu Hao': 'nhà cửa hay phát sinh nhiều khoản sửa vặt và mua sắm đồ đạc lặt vặt',
  'Phá Toái': 'dễ phải chỉnh sửa lại đồ đạc nhỏ hoặc đổi kế hoạch bài trí nơi ở giữa chừng',
  'Kiếp Sát': 'tránh vội chốt giao dịch nhà đất gấp gáp khi chưa xem kỹ hiện trạng và pháp lý',
  'Phục Binh': 'cần đọc kỹ từng điều khoản hợp đồng thuê mua nhà đất để phòng rủi ro ẩn',
  'Thiên Khốc': 'dễ bận tâm về bầu không khí gia trạch, hợp giữ không gian thoáng sáng ôn hòa',
  'Thiên Hư': 'tránh tin lời hứa bề ngoài khi xem nhà đất, cần kiểm tra thực tế hiện trạng công trình',
  'Thiên Riêu': 'chuộng bày biện nơi ở giàu cảm xúc, song cần tránh trang trí rườm rà tốn kém',
  'Đào Hoa': 'ưa không gian sống thoáng sáng nhiều giao lưu, cần giữ nếp nhà riêng tư gọn gàng',
};

function describeSatCoDamGlossVi(
  stars: readonly string[],
  id: CoreChapterDomain,
  palaceName: string,
): string {
  if (palaceName === 'Điền Trạch') {
    for (const raw of stars) {
      const base = extractBaseStarName(raw);
      const dienHit = DIEN_TRACH_SAT_GLOSS_BY_STAR_VI[base];
      if (dienHit) return dienHit;
    }
  }
  for (const raw of stars) {
    const base = extractBaseStarName(raw);
    const hit = SAT_CO_DAM_GLOSS_BY_STAR_VI[base]?.[id];
    if (hit) return hit;
  }
  const fallbackStar = stars[0] ? extractBaseStarName(stars[0]) : '';
  const realLife = fallbackStar ? describeAuxStarRealLife(fallbackStar, palaceName) : null;
  return realLife ? lowerFirstVi(realLife) : 'dễ gây va chạm, trở ngại và đòi hỏi giữ chừng mực tỉnh táo';
}

function buildConditionalFlipSentence(
  id: CoreChapterDomain,
  primary: TopicPalaceInput,
  tp: ReadingTamPhuongSnapshot | undefined,
  spine: ChartNarrativeSpineV2,
  silo: ReadingSiloId,
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const starNames =
    !primary.voChinhDieu && primary.majorStars.length > 0
      ? primary.majorStars.map((s) => s.name).join(' – ')
      : primary.borrowedMajorStars.length > 0
        ? `thế Vô Chính Diệu (chiếu ${primary.borrowedMajorStars.map((s) => s.name).join(' – ')})`
        : 'thế Vô Chính Diệu';
  const satSample = !isBacPhai
    ? extractResidentPhuTinh(primary, 'sat', silo)[0] ?? tp?.satBaiTinhVi[0]
    : undefined;
  const satName = satSample ? extractBaseStarName(satSample) : 'sát tinh hội xung';
  const hasMark = !isBacPhai && (primary.tuanTrung || primary.trietLo);
  const markName = hasMark ? palaceMarkLabel(primary) : '';

  // Inspect seated natal Tứ Hóa on primary palace so we NEVER say "nếu gặp Hóa Kỵ/Quyền" when ALREADY seated!
  const seatedTransforms = new Set(
    [...primary.majorStars, ...primary.minorStars]
      .map((s) => s.sihuaTransform)
      .filter((t): t is string => Boolean(t)),
  );
  const hasSeatedKy = seatedTransforms.has('Hóa Kỵ');
  const hasSeatedQuyen = seatedTransforms.has('Hóa Quyền');
  const hasSeatedLoc = seatedTransforms.has('Hóa Lộc');
  const hasSeatedKhoa = seatedTransforms.has('Hóa Khoa');

  if (isBacPhai) {
    switch (id) {
      case 'ban-than':
        return `Điều kiện đổi chiều: nếu Đại Vận hoặc Lưu Niên phi Hóa Lộc, Hóa Khoa nhập trục Mệnh (${primary.branchVi}) thì bản mệnh mở bước tiến rõ rệt; ngược lại, nếu đụng mũi Phi Kỵ xung thẳng bản cung thì cần thu gọn bước đi để giữ gốc.`;
      case 'nghe':
        return `Điều kiện đổi chiều: nếu hạn năm đưa Lộc – Quyền nhập Quan Lộc (${primary.branchVi}) thì vị thế chuyên môn bật lên nhanh; ngược lại, nếu gặp mũi Phi Kỵ xung chiếu hay kích hoạt Tự Hóa Kỵ thì nên giữ chắc việc lõi thay vì đổi chỗ vội.`;
      case 'tai-dien':
        return `Điều kiện đổi chiều: nếu mũi Phi Lộc nhập Tài – Điền không bị Tự Hóa Kỵ phá thì của cải tụ giữ bền vững; ngược lại, nếu Kỵ động xung thẳng cung Khố thì phải khóa chặt chi tiêu và hoãn khoản xuất vốn lớn.`;
      case 'tinh-cam':
        return `Điều kiện đổi chiều: nếu hạn phi Lộc – Khoa vào trục Phu Thê (${primary.branchVi}) thì tình cảm ấm êm, thuận hòa; ngược lại, nếu gặp Kỵ xung từ đối cung thì cần hạ giọng đối thoại sớm để tránh rạn nứt.`;
      case 'theo-nam':
        return `Điều kiện đổi chiều: nếu tháng vận kích hoạt cung đón Lộc động thì thuận tay mở việc; ngược lại, nếu vào tháng chạm cung nhận Kỵ xung thì cần chậm lại một nhịp để tránh sai sót.`;
    }
  }

  const kyTrigger = hasSeatedKy
    ? `kích hoạt thêm tầng Hóa Kỵ trùng phùng cùng ${satName}`
    : `đụng Hóa Kỵ cùng ${satName}`;
  const kyOrSatTrigger = hasSeatedKy
    ? `kích hoạt thêm Hóa Kỵ trùng phùng hay ${satName}`
    : `đụng ${satName} hay Hóa Kỵ`;
  const locKhoaOpen = hasSeatedKy
    ? 'gặp vận có Hóa Khoa chiếu giải thế Hóa Kỵ sẵn có cùng Hóa Lộc trợ lực'
    : hasSeatedLoc && hasSeatedKhoa
      ? 'gặp vận có Hóa Quyền bồi thêm thế Lộc – Khoa sẵn có'
      : hasSeatedLoc
        ? 'gặp vận có Hóa Khoa, Hóa Quyền trợ thêm thế Hóa Lộc sẵn có'
        : hasSeatedKhoa
          ? 'gặp vận có Hóa Lộc bồi thêm thế Hóa Khoa sẵn có'
          : 'gặp vận có Hóa Lộc, Hóa Khoa hội chiếu';
  const careerOpen = hasSeatedQuyen
    ? 'gặp năm có Hóa Lộc, Hóa Khoa điều hòa thế Hóa Quyền sẵn có tại Quan Lộc'
    : hasSeatedLoc
      ? 'gặp năm có Hóa Quyền, Hóa Khoa nâng tầm thế Hóa Lộc sẵn có tại Quan Lộc'
      : 'gặp năm có Hóa Lộc, Hóa Quyền mở lối vào Quan Lộc';
  const wealthOpen = hasSeatedLoc
    ? 'gặp năm có Lộc Tồn hay Hóa Khoa bồi thêm thế Hóa Lộc sẵn có trên trục Tài – Điền'
    : 'gặp năm có Lộc Tồn, Hóa Lộc hội trục Tài – Điền';

  switch (id) {
    case 'ban-than':
      return hasMark
        ? `Nếu bền chí đi qua nhịp chặn ${markName} và ${locKhoaOpen} thì ${starNames} phát mạnh; ngược lại nếu nóng vội lúc ${kyOrSatTrigger} thì dễ chững đà.`
        : `Nếu ${locKhoaOpen} về Mệnh (${primary.branchVi}) thì ${starNames} thuận tay; ngược lại nếu ${kyTrigger} thì dễ sinh áp lực và va chạm.`;
    case 'nghe':
      return hasMark
        ? `Nếu giữ vững chuẩn mực qua giai đoạn ${markName} tại Quan Lộc (${primary.branchVi}) thì đường nghề bật lên bền; ngược lại nếu đổi việc vội khi ${kyOrSatTrigger} thì dễ lỡ nhịp.`
        : `Nếu ${careerOpen} (${primary.branchVi}) thì ${starNames} ghi dấu rõ; ngược lại nếu ${kyTrigger} thì nên giữ chắc chuyên môn lõi.`;
    case 'tai-dien':
      return hasMark
        ? `Nếu giữ nhịp chậm chắc của ${markName} tại ${primary.palaceName} (${primary.branchVi}) và giữ khoản dự phòng vững thì tiền tụ bền; ngược lại nếu vội xuống tiền lúc ${kyOrSatTrigger} thì dễ hao hụt.`
        : `Nếu ${wealthOpen} thì ${starNames} sinh lợi rõ; ngược lại nếu ${kyOrSatTrigger} mà ham mạo hiểm thì dễ mất vốn gốc.`;
    case 'tinh-cam':
      return hasMark
        ? `Nếu kiên nhẫn đi qua độ chững của ${markName} tại Phu Thê (${primary.branchVi}) thì tình cảm càng sau càng bền; ngược lại nếu để cái tôi lớn khi ${kyOrSatTrigger} thì dễ lạnh nhạt.`
        : `Nếu giữ thói quen nói thẳng ôn hòa khi gặp vận thuận về Phu Thê (${primary.branchVi}) thì ${starNames} ấm êm; ngược lại nếu dồn nén lúc ${kyOrSatTrigger} thì dễ rạn nứt.`;
    case 'theo-nam': {
      const hasDynamicAxisKy =
        hasSeatedKy ||
        [...spine.daiHanSihua, ...spine.luuNienSihua].some(
          (t) =>
            t.transformVi === 'Hóa Kỵ' &&
            t.branchIndex !== undefined &&
            (t.branchIndex === primary.branchIndex ||
              t.branchIndex === getXungChieuIndex(primary.branchIndex)),
        );
      return hasDynamicAxisKy
        ? `Nếu tận dụng tháng đón Hóa Lộc, Hóa Khoa hóa giải áp lực Hóa Kỵ trên trục hạn thì kết quả vẫn sáng; ngược lại nếu mở lớn lúc chạm tầng Kỵ trùng phùng hay ${satName} thì dễ hao sức.`
        : `Nếu dồn lực đúng tháng gặp Hóa Lộc, Hóa Khoa hội sáng thì kết quả rõ rệt; ngược lại nếu mở lớn đúng lúc chạm Hóa Kỵ hay ${satName} thì dễ hao sức.`;
    }
  }
}

function describeAuxiliaryBalance(
  id: CoreChapterDomain,
  primary: TopicPalaceInput,
  pureCat: readonly string[],
  pureSat: readonly string[],
  sihuaLabels: readonly string[],
  silo: ReadingSiloId = 'nam-phai',
  bacPhaiContext?: BacPhaiContextInput,
): string {
  const { catHint, satHint } = summarizeAuxRoleHint(id, primary, pureCat, pureSat);
  const sihuaTail =
    sihuaLabels.length > 0 ? `; tầng Tứ Hóa bản mệnh nổi rõ ${joinListVi(sihuaLabels)}` : '';
  const v = (primary.branchIndex + pureCat.length + pureSat.length) % 3;

  // Bắc Phái Reconciliation: tailor dual-tension gloss by star AND chapter domain (ZERO cloning Văn Xương speech onto Văn Khúc Tài Bạch!)
  if (silo === 'bac-phai-phi-tinh' && pureCat.length > 0 && bacPhaiContext) {
    const oppIdx = getXungChieuIndex(primary.branchIndex);
    const clashedNotes: string[] = [];
    const buildDomainCaution = (baseStar: string): string => {
      if (id === 'tai-dien') {
        return baseStar === 'Văn Khúc'
          ? 'nên cần rà chặt sổ sách, khế ước và dòng tiền thực, tránh để sơ suất giấy tờ hay chi tiêu cảm tính làm thất thoát tài sản'
          : 'nên cần minh bạch chứng từ, điều khoản tài chính và giữ khoản dự phòng chắc tay';
      }
      if (id === 'nghe') {
        return baseStar === 'Văn Xương'
          ? 'nên cần rà kỹ văn bản, kế hoạch công việc và chốt gọn phạm vi trách nhiệm để tránh vướng mắc giấy tờ'
          : 'nên cần giữ nhịp phối hợp rõ ràng và tránh để việc phụ làm đứt mạch chuyên môn';
      }
      if (id === 'tinh-cam') {
        return 'nên cần giữ lời ăn tiếng nói ôn hòa, minh bạch và tránh mang áp lực bên ngoài vào đời sống chung';
      }
      return 'nên cần giữ suy nghĩ mạch lạc, rạch ròi giữa lý trí và cảm xúc trước các quyết định quan trọng';
    };
    const buildStarTrait = (baseStar: string): string => {
      if (baseStar === 'Văn Khúc') {
        return id === 'tai-dien'
          ? 'vốn linh hoạt trong tính toán dòng tiền và thương lượng'
          : 'vốn khéo léo, tinh tế trong ứng xử';
      }
      if (baseStar === 'Văn Xương') return 'vốn mang nét mạch lạc, rành mạch về văn thư và học thuật';
      return 'vốn có sức trợ lực và kết nối';
    };

    for (const rawCat of pureCat) {
      const baseStar = extractBaseStarName(rawCat);
      const stKy = (bacPhaiContext.selfTransforms ?? []).find(
        (st) =>
          st.starName === baseStar &&
          st.transform === 'Hóa Kỵ' &&
          (st.branchIndex === primary.branchIndex || st.branchIndex === oppIdx),
      );
      if (stKy) {
        const kLabel = stKy.kind === 'huong_tam' ? 'Hướng Tâm Tự Hóa Kỵ' : 'Ly Tâm Tự Hóa Kỵ';
        const locPhrase =
          stKy.branchIndex === oppIdx
            ? `từ đối cung ${stKy.palaceName} xung chiếu`
            : `ngay tại ${stKy.palaceName}`;
        clashedNotes.push(
          `${baseStar} ${buildStarTrait(baseStar)} nhưng đang chịu ${kLabel} ${locPhrase}, ${buildDomainCaution(baseStar)}`,
        );
        continue;
      }
      const flKy = (bacPhaiContext.outboundFlights ?? []).find(
        (f) =>
          f.starName === baseStar &&
          f.transform === 'Hóa Kỵ' &&
          (f.targetBranchIndex === primary.branchIndex || f.targetBranchIndex === oppIdx),
      );
      if (flKy) {
        const dirPhrase =
          flKy.targetBranchIndex === oppIdx
            ? `từ ${flKy.fromPalaceName} phi Hóa Kỵ xung chiếu`
            : `từ ${flKy.fromPalaceName} phi Hóa Kỵ nhập thẳng ${primary.palaceName}`;
        clashedNotes.push(
          `${baseStar} ${buildStarTrait(baseStar)} nhưng đang gánh lực ${dirPhrase}, ${buildDomainCaution(baseStar)}`,
        );
      }
    }
    if (clashedNotes.length > 0) {
      return trimClauseToWordBudget(`Trên trục ${primary.palaceName}, ${clashedNotes[0]}${sihuaTail}`, 52);
    }
  }

  // Nam Phái & Toàn Thư: strictly separate seated Cát/Phụ tinh from Sát/Cô/Dâm tinh — ZERO positive-washing!
  if (silo !== 'bac-phai-phi-tinh' && primary.palaceName !== 'Tật Ách') {
    const rawSeatedCat = extractResidentPhuTinh(primary, 'cat', silo);
    const rawSeatedSat = extractResidentPhuTinh(primary, 'sat', silo);
    const seatedPureCat = rawSeatedCat.filter((lbl) => !SAT_CO_DAM_SEPARATE_SET.has(extractBaseStarName(lbl)));
    const seatedDaoHoa = rawSeatedCat.filter((lbl) => extractBaseStarName(lbl) === 'Đào Hoa');
    const seatedSatCoDam = [...rawSeatedSat, ...seatedDaoHoa];

    const seatedSatBaseSet = new Set(seatedSatCoDam.map(extractBaseStarName));
    const aspectKhongKiep = pureSat
      .map(extractBaseStarName)
      .filter((name) => (name === 'Địa Không' || name === 'Địa Kiếp') && !seatedSatBaseSet.has(name));
    const uniqueAspectKk = [...new Set(aspectKhongKiep)];
    const kkTail = uniqueAspectKk.length > 0 ? `, thêm ${uniqueAspectKk.join(' – ')} hội chiếu` : '';

    if (seatedPureCat.length > 0 && seatedSatCoDam.length > 0) {
      const catPick = seatedPureCat.slice(0, 2);
      const satPick = seatedSatCoDam.slice(0, 2);
      const catOnlyHint = summarizeAuxRoleHint(id, primary, catPick, []).catHint;
      const catShort = lowerFirstVi(catOnlyHint.split(', đồng thời ')[0] ?? catOnlyHint);
      const satShort = describeSatCoDamGlossVi(satPick, id, primary.palaceName);
      const catVerb = /^(giúp|tăng|mang|tạo|mở|củng|nâng|giữ|làm)\b/i.test(catShort) ? catShort : `giúp ${catShort}`;
      const satVerb = /^(tạo|nhắc|báo|dễ|hay|làm|khiến|gây)\b/i.test(satShort) ? satShort : `khiến ${satShort}`;
      return ensureSentence(
        `Ngay tại ${primary.palaceName} (${primary.branchVi}), ${joinListVi(catPick)} ${catVerb}; còn ${joinListVi(satPick)} ${satVerb}${kkTail}`,
      );
    }
    if (seatedPureCat.length > 0) {
      const catPick = seatedPureCat.slice(0, 3);
      const leadStar = extractBaseStarName(catPick[0]!);
      const lifeRaw = describeAuxStarRealLife(leadStar, primary.palaceName) ?? '';
      const lifeSnippet = lifeRaw ? lowerFirstVi(sanitizeConsumerProse(lifeRaw).replace(/[.!?]+$/, '')) : '';
      const catOnlyHint = summarizeAuxRoleHint(id, primary, catPick, []).catHint;
      const shortHint = lowerFirstVi(catOnlyHint.split(', đồng thời ')[0] ?? catOnlyHint);
      const traitClause = lifeSnippet ? `nổi bật nét ${lifeSnippet}` : shortHint;
      return ensureSentence(
        `Ngay tại ${primary.palaceName} (${primary.branchVi}), cát tinh ${joinListVi(catPick)} tọa thủ, ${traitClause}${kkTail}`,
      );
    }
    if (seatedSatCoDam.length > 0) {
      const satPick = seatedSatCoDam.slice(0, 3);
      const satShort = describeSatCoDamGlossVi(satPick, id, primary.palaceName);
      const satVerb = /^(tạo|nhắc|báo|dễ|hay|làm|khiến|gây)\b/i.test(satShort) ? satShort : `khiến ${satShort}`;
      return ensureSentence(
        `Ngay tại ${primary.palaceName} (${primary.branchVi}), ${joinListVi(satPick)} tọa thủ ${satVerb}${kkTail}`,
      );
    }
  }

  if (pureCat.length > 0 && pureSat.length > 0) {
    const mixedFrames = [
      `Lớp phụ tinh tạo thế giằng co rõ nét: ${joinListVi(pureCat)} ${lowerFirstVi(catHint)}, trong khi ${joinListVi(pureSat)} ${lowerFirstVi(satHint)}${sihuaTail}`,
      `Trên trục ${primary.palaceName}, ${joinListVi(pureCat)} góp sức ${lowerFirstVi(catHint)}, đối trọng với sức ép từ ${joinListVi(pureSat)} (${lowerFirstVi(satHint)})${sihuaTail}`,
      `Cán cân phụ tinh ghi nhận lực trợ từ ${joinListVi(pureCat)} đi kèm sức ép ${joinListVi(pureSat)} — vừa mở cơ hội vừa ${lowerFirstVi(satHint)}${sihuaTail}`,
    ];
    return trimClauseToWordBudget(mixedFrames[v]!, 46);
  }
  if (pureCat.length > 0) {
    const catFrames = [
      `Lớp phụ tinh trên trục nghiêng hẳn về chiều trợ lực nhờ ${joinListVi(pureCat)}, giúp ${lowerFirstVi(catHint)}${sihuaTail}`,
      `Cát tinh ${joinListVi(pureCat)} hội về ${primary.palaceName}, đóng vai trò ${lowerFirstVi(catHint)}${sihuaTail}`,
      `Điểm cộng sáng của trục ${primary.palaceName} nằm ở nhóm ${joinListVi(pureCat)} (${lowerFirstVi(catHint)})${sihuaTail}`,
    ];
    return trimClauseToWordBudget(catFrames[v]!, 42);
  }
  if (pureSat.length > 0) {
    const satFrames = [
      `Áp lực phụ tinh dồn rõ vào nhóm ${joinListVi(pureSat)}, ${lowerFirstVi(satHint)}${sihuaTail}`,
      `Tam phương tụ nhóm sao tạo ma sát gồm ${joinListVi(pureSat)} (${lowerFirstVi(satHint)})${sihuaTail}`,
      `Cần lưu tâm lực va đập từ ${joinListVi(pureSat)} trên trục ${primary.palaceName}, vốn ${lowerFirstVi(satHint)}${sihuaTail}`,
    ];
    return trimClauseToWordBudget(satFrames[v]!, 42);
  }
  if (sihuaLabels.length > 0) {
    return ensureSentence(
      silo === 'bac-phai-phi-tinh'
        ? `Sinh Niên Tứ Hóa trên trục ${id === 'theo-nam' ? 'vận' : primary.palaceName} quy tụ ${joinListVi(sihuaLabels)}`
        : `Điểm sáng nổi bật trên trục ${id === 'theo-nam' ? 'hạn' : primary.palaceName} là Tứ Hóa bản mệnh ${joinListVi(sihuaLabels)}`,
    );
  }
  return '';
}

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
  readonly targetYear?: number | undefined;
  readonly siloRules?: readonly SiloMatchedRuleInput[] | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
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
    targetYear,
    siloRules = [],
    bacPhaiContext,
  } = params;

  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const primary = palaces[0];
  const suppliedTp =
    !isBacPhai &&
    chapterEvidence?.tamPhuong &&
    primary &&
    chapterEvidence.tamPhuong.focusBranchIndex === primary.branchIndex
      ? chapterEvidence.tamPhuong
      : undefined;
  const tp: ReadingTamPhuongSnapshot | undefined =
    suppliedTp ??
    (primary ? buildTamPhuongFromPalaces(primary, allPalaces, palaceAgeByBranch, silo) : undefined);

  const sentences: string[] = [];
  const highlights: string[] = [];
  const isConfirmedActiveDaiHan = Boolean(
    primary &&
      spine.activeDaiHanPalace &&
      spine.activeDaiHanPalace.branchIndex === primary.branchIndex,
  );
  const priorChapterRef =
    id === 'theo-nam' && primary && isConfirmedActiveDaiHan
      ? getEarlierChapterRefForPalace(primary.palaceName)
      : undefined;

  if (tp && primary && priorChapterRef) {
    // Anti-Clone Ch 6 guard: Core already referenced priorChapterRef ONCE — DO NOT repeat `"đã phân tích nền tĩnh ở..."`
    // and DO NOT wrap `oppName` / `triadNames` in nested parens (which produced `Phúc Đức – Mão – Thiên Di – Mùi`)!
    const oppName = tp.opposite ? `${tp.opposite.palaceName} (${tp.opposite.branchVi})` : 'đối cung';
    const triadNames = tp.triads.map((t) => `${t.palaceName} (${t.branchVi})`).join(' và ');
    const axisBranches = new Set([
      primary.branchIndex,
      tp.oppositeBranchIndex,
      ...tp.triadBranchIndices,
    ]);
    const dhAxisSihua = spine.daiHanSihua.filter(
      (t) =>
        (t.transformVi === 'Hóa Lộc' || t.transformVi === 'Hóa Kỵ') &&
        t.branchIndex !== undefined &&
        axisBranches.has(t.branchIndex),
    );
    const lnAxisSihua = spine.luuNienSihua.filter(
      (t) =>
        (t.transformVi === 'Hóa Lộc' || t.transformVi === 'Hóa Kỵ') &&
        t.branchIndex !== undefined &&
        axisBranches.has(t.branchIndex),
    );
    const hasAxisSihua = dhAxisSihua.length > 0 || lnAxisSihua.length > 0;
    const triadPhrase = triadNames
      ? isBacPhai
        ? ` nối trục cung vị đối ứng ${triadNames}`
        : ` cùng hai cánh tam hợp ${triadNames}`
      : '';
    sentences.push(
      ensureSentence(
        isBacPhai
          ? hasAxisSihua
            ? `Trên trục đối ứng của ${primary.palaceName} (${getBacPhaiCungRoleVi(primary.palaceName)}) sang đối cung ${oppName}${triadPhrase}, nhịp chuyển năm ${targetYear ?? 'đang xét'} bị chi phối trực tiếp bởi mạch Ngã Cung / Tha Cung liên kết và các mũi Phi Tứ Hóa nhập / xung`
            : `Trên trục đối ứng của ${primary.palaceName} (${getBacPhaiCungRoleVi(primary.palaceName)}) sang đối cung ${oppName}${triadPhrase}, biến chuyển năm ${targetYear ?? 'đang xét'} đi theo sự phối động của Lưu Niên và Phi Tứ Hóa nhập / xung`
          : hasAxisSihua
            ? `Trên trục đối chiếu nối ${primary.palaceName} với đối cung ${oppName}${triadPhrase}, biến số quyết định nhịp chuyển năm ${targetYear ?? 'đang xét'} đến từ các tầng Tứ Hóa lưu động kích hoạt trực tiếp vào trục này`
            : `Trên trục đối chiếu nối ${primary.palaceName} với đối cung ${oppName}${triadPhrase}, điểm tạo chuyển nhịp năm ${targetYear ?? 'đang xét'} chủ yếu đến từ sự phối động của cung Lưu Niên cùng Tứ Hóa lưu động`,
      ),
    );
    if (!isBacPhai) {
      for (const ap of palaces) {
        if (ap.palaceName === 'Tật Ách') continue;
        const apCatRaw = extractResidentPhuTinh(ap, 'cat', silo);
        const apPureCat = apCatRaw.filter((lbl) => !SAT_CO_DAM_SEPARATE_SET.has(extractBaseStarName(lbl)));
        const apDaoHoa = apCatRaw.filter((lbl) => extractBaseStarName(lbl) === 'Đào Hoa');
        const apSat = [...extractResidentPhuTinh(ap, 'sat', silo), ...apDaoHoa];
        if (apPureCat.length > 0 && apSat.length > 0) {
          const catShort = lowerFirstVi(summarizeAuxRoleHint(id, ap, apPureCat.slice(0, 2), []).catHint.split(', đồng thời ')[0]!);
          const satShort = describeSatCoDamGlossVi(apSat.slice(0, 1), id, ap.palaceName);
          sentences.push(
            ensureSentence(
              `Ngay tại ${ap.palaceName} (${ap.branchVi}), ${joinListVi(apPureCat.slice(0, 2))} giúp ${catShort}, nhưng ${apSat[0]} khiến ${satShort}`,
            ),
          );
          break;
        }
        if (apPureCat.length > 0) {
          const catShort = lowerFirstVi(summarizeAuxRoleHint(id, ap, apPureCat.slice(0, 2), []).catHint.split(', đồng thời ')[0]!);
          sentences.push(
            ensureSentence(`Ngay tại ${ap.palaceName} (${ap.branchVi}), cát tinh ${joinListVi(apPureCat.slice(0, 2))} giúp ${catShort}`),
          );
          break;
        }
        if (apSat.length > 0) {
          const satShort = describeSatCoDamGlossVi(apSat.slice(0, 2), id, ap.palaceName);
          sentences.push(
            ensureSentence(`Ngay tại ${ap.palaceName} (${ap.branchVi}), ${joinListVi(apSat.slice(0, 2))} khiến ${satShort}`),
          );
          break;
        }
      }
    }
    if (dhAxisSihua.length > 0) {
      const dhBits = dhAxisSihua.map((t) =>
        `${formatSihuaHostLabel(t.starName, t.transformVi)} (${t.palaceName ?? t.branchVi ?? ''})`.replace(/\(\s*\)/, '').trim(),
      );
      highlights.push(
        `${isBacPhai ? 'Phi Hóa Đại Vận' : 'Tứ Hóa Đại Hạn'} trên trục${spine.daiHanStemVi ? ` (can ${spine.daiHanStemVi})` : ''}: ${dhBits.join(' · ')}.`,
      );
    }
    if (lnAxisSihua.length > 0) {
      const lnBits = lnAxisSihua.map((t) =>
        `${formatSihuaHostLabel(t.starName, t.transformVi)} (${t.palaceName ?? t.branchVi ?? ''})`.replace(/\(\s*\)/, '').trim(),
      );
      highlights.push(
        `${isBacPhai ? 'Phi Hóa Lưu Niên' : 'Tứ Hóa Lưu Niên'} ${targetYear ?? ''} trên trục: ${lnBits.join(' · ')}.`.replace(/\s+trên trục:/, ' trên trục:'),
      );
    }
  } else if (tp && primary) {
    // Dynamic 3-Ring Spatial Weighting — ZERO cloned macro-templates!
    sentences.push(...describeTamPhuongDynamic(id, primary, tp, silo));

    // Merge primary palace's seated auxiliary stars (e.g. Văn Khúc / Văn Xương in Tài Bạch!) with Tam Phương aspect stars!
    const residentCat = extractResidentPhuTinh(primary, 'cat', silo);
    const residentSat = extractResidentPhuTinh(primary, 'sat', silo);
    const pureCat = filterPurePhuTinhLabels([...residentCat, ...tp.catTinhVi], 'cat', silo).slice(0, 4);
    const pureSat = filterPurePhuTinhLabels([...residentSat, ...tp.satBaiTinhVi], 'sat', silo).slice(0, 4);

    // Tứ Hóa Bản Mệnh on this axis (Bản cung + Tam Phương; in Ch1 also include Phúc Đức so Thiên Cơ Hóa Lộc (Phúc Đức) stays grounded!)
    const axisBranches = new Set([
      primary.branchIndex,
      tp.oppositeBranchIndex,
      ...tp.triadBranchIndices,
      ...(id === 'ban-than' && palaces[1] ? [palaces[1].branchIndex] : []),
    ]);
    const axisNatalSihua = spine.banMenhSihua
      .filter((t) => t.branchIndex !== undefined && axisBranches.has(t.branchIndex))
      .slice()
      .sort((a, b) => {
        const rank = (x: ReadingSihuaTransformInput) =>
          (x.transformVi === 'Hóa Kỵ' ? 4 : x.transformVi === 'Hóa Lộc' ? 3 : 2) +
          (x.palaceName === 'Mệnh' ? 2 : 0);
        return rank(b) - rank(a);
      });
    const sihuaLabels = axisNatalSihua
      .slice(0, 4)
      .map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` (${t.palaceName})` : ''}`);

    const auxSentence = describeAuxiliaryBalance(id, primary, pureCat, pureSat, sihuaLabels, silo, bacPhaiContext);
    if (auxSentence) {
      sentences.push(auxSentence);
    }
    if (silo !== 'bac-phai-phi-tinh' && (id === 'ban-than' || id === 'tai-dien') && palaces.length > 1) {
      const secPal = palaces.find(
        (p, idx) =>
          idx > 0 &&
          p.palaceName !== 'Tật Ách' &&
          (extractResidentPhuTinh(p, 'cat', silo).length > 0 || extractResidentPhuTinh(p, 'sat', silo).length > 0),
      );
      if (secPal) {
        const secCatRaw = extractResidentPhuTinh(secPal, 'cat', silo);
        const secPureCat = secCatRaw.filter((lbl) => !SAT_CO_DAM_SEPARATE_SET.has(extractBaseStarName(lbl)));
        const secDaoHoa = secCatRaw.filter((lbl) => extractBaseStarName(lbl) === 'Đào Hoa');
        const secSat = [...extractResidentPhuTinh(secPal, 'sat', silo), ...secDaoHoa];
        const currentAuxText = auxSentence ?? '';
        const unmentionedCat = secPureCat.filter((st) => !currentAuxText.includes(extractBaseStarName(st))).slice(0, 2);
        const unmentionedSat = secSat.filter((st) => !currentAuxText.includes(extractBaseStarName(st))).slice(0, 1);
        if (unmentionedCat.length > 0 && unmentionedSat.length > 0) {
          const catShort = lowerFirstVi(summarizeAuxRoleHint(id, secPal, unmentionedCat, []).catHint.split(/,\s*(?:đồng thời|và)\s*/)[0]!);
          const satShort = describeSatCoDamGlossVi(unmentionedSat, id, secPal.palaceName).split(/,\s*|\s+hoặc\s+/)[0]!;
          sentences.push(
            ensureSentence(
              `Ngay tại ${secPal.palaceName} (${secPal.branchVi}), ${joinListVi(unmentionedCat)} giúp ${catShort}, riêng ${unmentionedSat[0]} khiến ${satShort}`,
            ),
          );
        } else if (unmentionedCat.length > 0) {
          const catShort = lowerFirstVi(summarizeAuxRoleHint(id, secPal, unmentionedCat, []).catHint.split(', đồng thời ')[0]!);
          sentences.push(
            ensureSentence(
              `Ngay tại ${secPal.palaceName} (${secPal.branchVi}), ${joinListVi(unmentionedCat)} giúp ${catShort}`,
            ),
          );
        } else if (unmentionedSat.length > 0) {
          const satShort = describeSatCoDamGlossVi(unmentionedSat, id, secPal.palaceName);
          sentences.push(
            ensureSentence(
              `Ngay tại ${secPal.palaceName} (${secPal.branchVi}), ${unmentionedSat[0]} khiến ${satShort}`,
            ),
          );
        }
      }
    }

    // Authentic natal on-axis Khoa giải Kỵ surfacing in Ch 1–4 when Hóa Khoa & Hóa Kỵ sit on valid axis!
    const validKhoaOffsets = isBacPhai ? new Set([0, 6]) : new Set([0, 4, 6, 8]);
    const axisKy = axisNatalSihua.find((t) => t.transformVi === 'Hóa Kỵ' && t.branchIndex !== undefined);
    const axisKhoa = axisKy
      ? spine.banMenhSihua.find(
          (t) =>
            t.transformVi === 'Hóa Khoa' &&
            t.branchIndex !== undefined &&
            validKhoaOffsets.has((((t.branchIndex - axisKy.branchIndex!) % 12) + 12) % 12),
        )
      : undefined;
    if (axisKy && axisKhoa && axisKy.branchIndex !== undefined && axisKhoa.branchIndex !== undefined) {
      const off = (((axisKhoa.branchIndex - axisKy.branchIndex) % 12) + 12) % 12;
      const relVi = off === 0 ? 'đồng cung' : off === 6 ? 'đối cung xung chiếu' : 'hội chiếu tam hợp';
      const khoaLabel = `${formatSihuaHostLabel(axisKhoa.starName, 'Hóa Khoa')}${axisKhoa.palaceName ? ` (${axisKhoa.palaceName})` : ''}`;
      const kyLabel = `${formatSihuaHostLabel(axisKy.starName, 'Hóa Kỵ')}${axisKy.palaceName ? ` (${axisKy.palaceName})` : ''}`;
      const khoaGiaiSentence = isBacPhai
        ? `Trục Phi Hóa xuất hiện thế Khoa giải Kỵ khi ${khoaLabel} ${relVi} ${kyLabel}, giúp giảm độ gắt nhờ sự tỉnh táo và cách xử sự rõ ràng`
        : silo === 'toan-thu'
          ? `Chiếu theo cổ lệ Khoa giải Kỵ của Toàn Thư, ${khoaLabel} ${relVi} ${kyLabel} giúp làm dịu sức ép và mở hướng xử lý sáng rõ`
          : `Điểm hóa giải đáng quý nằm ở thế Khoa giải Kỵ: ${khoaLabel} ${relVi} với ${kyLabel}, giúp dịu bớt sức ép bằng tri thức và cách xử sự minh bạch`;
      sentences.push(ensureSentence(khoaGiaiSentence));
      chapterLedger.emittedRuleIds.add('collision:khoa_giai');
    }

    if (sihuaLabels.length > 0) {
      const hlPrefix = isBacPhai
        ? id === 'theo-nam'
          ? `Sinh Niên Tứ Hóa trên trục vận (${primary.palaceName})`
          : `Sinh Niên Tứ Hóa mạch ${primary.palaceName}`
        : id === 'theo-nam'
          ? `Tứ Hóa hội trục hạn (${primary.palaceName})`
          : `Tứ Hóa bản mệnh trục ${primary.palaceName}`;
      highlights.push(`${hlPrefix}: ${joinListVi(sihuaLabels.slice(0, 4))}.`);
    }
  } else if (primary) {
    const localCat = extractResidentPhuTinh(primary, 'cat', silo).slice(0, 4);
    const localSat = extractResidentPhuTinh(primary, 'sat', silo).slice(0, 4);
    if (localCat.length > 0 || localSat.length > 0) {
      const catText = localCat.length > 0 ? `nhóm cát tinh ${joinListVi(localCat)}` : '';
      const satText = localSat.length > 0 ? `nhóm sát/bại tinh ${joinListVi(localSat)}` : '';
      sentences.push(
        ensureSentence(`Tại cung ${primary.palaceName}, lớp phụ tinh đồng cung gồm ${[catText, satText].filter(Boolean).join(' song hành với ')}`),
      );
    }
  }

  // Explicit, star-grounded conditional flip rule (`Nếu ... thì ...; ngược lại nếu ... thì ...`)
  // Emitted for EVERY chapter INCLUDING Ch 6 (`theo-nam`) even when `priorChapterRef` is active!
  if (primary && silo !== 'toan-thu') {
    const flipSent = buildConditionalFlipSentence(id, primary, tp, spine, silo);
    if (!sentences.some((s) => /ngược lại\s+nếu|ngược lại,\s+nếu/i.test(s))) {
      sentences.push(ensureSentence(flipSent));
    }
  }

  // Anti-Echo Rule Showcase: surface matched Tân Biên rules NOT already emitted verbatim in Lead!
  if (tuviRules.length > 0 && silo === 'nam-phai') {
    const unusedRules = tuviRules.filter((r) => {
      if (chapterLedger.emittedRuleIds.has(r.ruleId)) return false;
      if (/Giờ sinh[–-]cung Mệnh/i.test(r.term) || r.ruleId.includes('16.3.1')) return false;
      const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
      const cleaned = cleanRuleMeaning(r, allPalaces, borrowed, spine.nominalAge ?? spine.lifeStage);
      if (!cleaned || isBareLeadInStub(cleaned)) return false;
      if (/^Cung\s+[^\s]+\s*\([^)]+\)\s*thuộc thế Vô Chính Diệu/i.test(cleaned)) return false;
      const fp = fingerprintText(cleaned);
      return !chapterLedger.emittedFingerprints.has(fp);
    });
    const directUnused = unusedRules.filter((r) => !isRuleBorrowedOrAspect(r, primaryPalaceNames));
    const aspectUnused = unusedRules.filter((r) => isRuleBorrowedOrAspect(r, primaryPalaceNames));
    const maxBodyShowcase = sentences.length >= 3 ? 0 : 1;
    const showcase = [...directUnused.slice(0, 1), ...aspectUnused.slice(0, 1)].slice(0, maxBodyShowcase);

    const bodyRuleIds = new Set<string>();
    showcase.forEach((rule, idx) => {
      const borrowed = isRuleBorrowedOrAspect(rule, primaryPalaceNames);
      const clause = formatRuleNatural(
        rule,
        borrowed,
        idx + 1,
        allPalaces,
        spine.nominalAge ?? spine.lifeStage,
      );
      if (!clause || isBareLeadInStub(clause)) return;
      chapterLedger.emittedRuleIds.add(rule.ruleId);
      chapterLedger.emittedFingerprints.add(
        fingerprintText(cleanRuleMeaning(rule, allPalaces, borrowed, spine.nominalAge ?? spine.lifeStage)),
      );
      bodyRuleIds.add(rule.ruleId);
      sentences.push(trimClauseToWordBudget(clause, 36));
    });

    // Only emit highlight bullets from DISTINCT remaining rules NOT already echoed in `bodyVi` & never repeat same star term!
    // Prioritize classical `Tứ thế cung Mệnh` Five-Element rules first so Ch1 ALWAYS surfaces `chính tinh sinh nhập cho địa chi cung Mệnh`!
    const highlightRuleCandidates = unusedRules
      .filter((r) => !bodyRuleIds.has(r.ruleId))
      .sort((a, b) => {
        const score = (r: EvidenceMatchedRule) =>
          /Tứ thế|sinh nhập|sinh xuất|khắc nhập|khắc xuất|tỷ hòa/i.test(`${r.term} ${r.meaningVi}`)
            ? 3
            : isStructuralEvidenceRule(r)
              ? 1
              : 0;
        return score(b) - score(a);
      });
    const seenHighlightTerms = new Set<string>();
    for (const rule of highlightRuleCandidates) {
      if (highlights.length >= 3) break;
      const termKey = rule.term.trim().toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
      if (termKey && seenHighlightTerms.has(termKey)) continue;
      const borrowed = isRuleBorrowedOrAspect(rule, primaryPalaceNames);
      const cleanedMeaning = cleanRuleMeaning(rule, allPalaces, borrowed, spine.nominalAge ?? spine.lifeStage);
      if (!cleanedMeaning || isBareLeadInStub(cleanedMeaning)) continue;
      const trimmedMeaning = trimClauseToWordBudget(cleanedMeaning, 36);
      if (!trimmedMeaning || isBareLeadInStub(trimmedMeaning)) continue;
      if (termKey) seenHighlightTerms.add(termKey);
      chapterLedger.emittedRuleIds.add(rule.ruleId);
      chapterLedger.emittedFingerprints.add(fingerprintText(cleanedMeaning));
      const structural = isStructuralEvidenceRule(rule);
      if (structural) {
        // Avoid appending `(${rule.palace})` when `rule.term` already names the palace or ends with `(<Branch>)` (closes `(Ngọ; Huynh Đệ)` tuple leak!)
        const alreadyNamesPalace =
          rule.term.toLowerCase().includes(rule.palace.toLowerCase()) || /\([^)]+\)\s*$/.test(rule.term);
        const labelPrefix = alreadyNamesPalace ? rule.term : `${rule.term} tại cung ${rule.palace}`;
        highlights.push(ensureSentence(`${labelPrefix}: ${trimmedMeaning}`));
      } else {
        // DQ2 exact scope tagger: verify ALL named stars actually sit in `rule.palace` before emitting `(tọa thủ)`!
        const { scopeLabel, bodyPrefixVi } = classifyRuleScopeAndClarify(
          rule,
          primaryPalaceNames,
          allPalaces,
          trimmedMeaning,
        );
        const finalBody = bodyPrefixVi
          ? `${bodyPrefixVi} — ${lowerFirstVi(trimmedMeaning)}`
          : trimmedMeaning;
        const labelPrefix = `${rule.term} (${scopeLabel}, ${rule.palace})`;
        highlights.push(ensureSentence(`${labelPrefix}: ${finalBody}`));
      }
    }
  } else if (silo !== 'nam-phai') {
    const stageOrAge = spine.nominalAge ?? spine.lifeStage;
    const siloFormatOpts = { allPalaces, bacPhaiContext, spine };
    // Ch6 Anti-Clone Guard: NEVER paste static Ch1–Ch4 natal siloRules into Ch6 Interactions!
    const domainScopedSiloRules =
      id === 'theo-nam' ? siloRules.filter(isDynamicTimingSiloRule) : siloRules;
    const unusedSiloRules = domainScopedSiloRules.filter((r) => {
      if (chapterLedger.emittedRuleIds.has(r.ruleId)) return false;
      const sent = formatSiloRuleSentence(r, stageOrAge, siloFormatOpts);
      if (!sent) return false;
      if (isBacPhai && hasAlreadyEmittedTuHoa(sent, chapterLedger)) return false;
      return !chapterLedger.emittedFingerprints.has(fingerprintText(sent));
    });
    const bodyRuleIds = new Set<string>();
    for (const rule of unusedSiloRules.slice(0, 2)) {
      const sent = formatSiloRuleSentence(rule, stageOrAge, siloFormatOpts);
      if (!sent) continue;
      if (isBacPhai && hasAlreadyEmittedTuHoa(sent, chapterLedger)) continue;
      chapterLedger.emittedRuleIds.add(rule.ruleId);
      chapterLedger.emittedFingerprints.add(fingerprintText(sent));
      if (isBacPhai) recordEmittedTuHoaKeys(sent, chapterLedger);
      bodyRuleIds.add(rule.ruleId);
      sentences.push(trimClauseToWordBudget(sent, 38));
    }
    const hasMissingLienHoanInBody = (() => {
      if (!isBacPhai || id === 'theo-nam' || !bacPhaiContext) return false;
      const lh = analyzeBacPhaiLienHoan(allPalaces, bacPhaiContext);
      const focusB = new Set(palaces.map((p) => p.branchIndex));
      const bodyJoined = sentences.join(' ');
      const loopHit = lh.kyLoopHits.find((h) => focusB.has(h.fromBranchIndex));
      if (loopHit && !bodyJoined.includes(loopHit.kind === 'phan_cung_ky' ? 'Phản Cung Kỵ' : 'Hồi Đầu Kỵ')) {
        return true;
      }
      for (const b of focusB) {
        if (lh.chuyenKyByBranch[b] && !bodyJoined.includes('Chuyển Kỵ')) return true;
        const pts = lh.tuHoaPhaTuByBranch[b] ?? [];
        if (pts.some((p) => p.kind === 'tu_hoa_pha_loc') && !bodyJoined.includes('Tự Hóa Phá Lộc')) return true;
        if (pts.some((p) => p.kind === 'song_tu_hoa') && !bodyJoined.includes('Song Tự Hóa')) return true;
      }
      return false;
    })();

    if (isBacPhai && id !== 'theo-nam') {
      if (bodyRuleIds.size === 0 || id === 'tai-dien') {
        const phiLine = describeBacPhaiChapterPhiTinhSummary(
          id,
          palaces,
          bacPhaiContext,
          allPalaces,
          spine,
          chapterLedger,
        );
        if (
          phiLine &&
          !chapterLedger.emittedFingerprints.has(fingerprintText(phiLine)) &&
          !hasAlreadyEmittedTuHoa(phiLine, chapterLedger)
        ) {
          chapterLedger.emittedFingerprints.add(fingerprintText(phiLine));
          recordEmittedTuHoaKeys(phiLine, chapterLedger);
          sentences.push(trimClauseToWordBudget(phiLine, 48));
        }
      } else if (hasMissingLienHoanInBody && bacPhaiContext) {
        const lh = analyzeBacPhaiLienHoan(allPalaces, bacPhaiContext);
        const focusB = new Set(palaces.map((p) => p.branchIndex));
        const bodyJoined = sentences.join(' ');
        const directAdditions: string[] = [];
        const loopHit = lh.kyLoopHits.find((h) => focusB.has(h.fromBranchIndex));
        if (loopHit && !bodyJoined.includes(loopHit.kind === 'phan_cung_ky' ? 'Phản Cung Kỵ' : 'Hồi Đầu Kỵ')) {
          directAdditions.push(loopHit.summaryVi);
        } else {
          for (const b of focusB) {
            const chHit = lh.chuyenKyByBranch[b];
            if (chHit && !bodyJoined.includes('Chuyển Kỵ')) {
              directAdditions.push(chHit.summaryVi);
              break;
            }
          }
        }
        for (const b of focusB) {
          for (const h of lh.tuHoaPhaTuByBranch[b] ?? []) {
            if (
              (h.kind === 'tu_hoa_pha_loc' && !bodyJoined.includes('Tự Hóa Phá Lộc')) ||
              (h.kind === 'song_tu_hoa' && !bodyJoined.includes('Song Tự Hóa'))
            ) {
              if (!hasAlreadyEmittedTuHoa(h.summaryVi, chapterLedger)) {
                directAdditions.push(h.summaryVi);
              }
            }
          }
        }
        for (const add of directAdditions.slice(0, 2)) {
          const cleanAdd = ensureSentence(add);
          if (!chapterLedger.emittedFingerprints.has(fingerprintText(cleanAdd))) {
            chapterLedger.emittedFingerprints.add(fingerprintText(cleanAdd));
            recordEmittedTuHoaKeys(cleanAdd, chapterLedger);
            sentences.push(cleanAdd);
          }
        }
      }
    }
    // For Bắc Phái Phi Tinh, readingDocumentBuilder injects any omitted siloRules directly into bodyVi;
    // avoid double-emitting the exact same siloRules into highlightsVi (except 1 concise highlight on tinh-cam).
    for (const rule of unusedSiloRules.filter((r) => !bodyRuleIds.has(r.ruleId))) {
      if (isBacPhai && id !== 'tinh-cam') break;
      if (highlights.length >= (isBacPhai ? 2 : 3)) break;
      const sent = formatSiloRuleSentence(rule, stageOrAge, siloFormatOpts);
      if (!sent) continue;
      if (isBacPhai && hasAlreadyEmittedTuHoa(sent, chapterLedger)) continue;
      const trimmed = trimClauseToWordBudget(sent, 34);
      if (!trimmed) continue;
      chapterLedger.emittedRuleIds.add(rule.ruleId);
      chapterLedger.emittedFingerprints.add(fingerprintText(sent));
      if (isBacPhai) recordEmittedTuHoaKeys(sent, chapterLedger);
      // Fix `"Phúc Đức (Phúc Đức)"`: if rule.term already includes rule.palace, use branchVi instead!
      const termAlreadyHasPalace = rule.term.toLowerCase().includes(rule.palace.toLowerCase());
      const branchForPalace = allPalaces.find((p) => p.palaceName === rule.palace)?.branchVi;
      const parenLabel = termAlreadyHasPalace
        ? branchForPalace
          ? ` (${branchForPalace})`
          : ''
        : ` (${rule.palace})`;
      highlights.push(ensureSentence(`${rule.term}${parenLabel}: ${trimmed}`));
    }
    if (bodyRuleIds.size === 0 && domainScopedSiloRules.length === 0 && id !== 'theo-nam') {
      const siloLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
      sentences.push(
        isBacPhai
          ? `Theo mạch Bắc Phái Phi Tinh Tứ Hóa, tương tác trên trục cung được đọc trực tiếp từ 18 chính–phụ tinh cùng các mũi Phi Tứ Hóa và Tự Hóa, tách biệt khỏi hệ phụ tinh Tam Hợp.`
          : `Với hệ phái ${siloLabel}, tương tác tam phương được đọc theo đúng độ sáng và hệ Tứ Hóa nội tại của hệ phái, tách biệt khỏi bộ quy tắc Nam Phái.`,
      );
    }
  } else if (primary) {
    const zeroRuleNoteByDomain: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': `Với thế sao nhiều lớp tại ${primary.palaceName} (${primary.branchVi}), độ vững của bản mệnh thể hiện qua cách cân giữa nội lực chính tinh và lực nâng từ tam phương.`,
      nghe: `Tại ${primary.palaceName} (${primary.branchVi}), sức bật nghề nghiệp nằm ở mức ăn khớp giữa chính tinh bản cung và các cánh hỗ trợ từ Mệnh – Tài.`,
      'tai-dien': `Nhịp tài khí tại ${primary.palaceName} (${primary.branchVi}) đòi hỏi nhìn đồng thời cả dòng vào từ tam phương lẫn kỷ luật giữ của nơi bản cung.`,
      'tinh-cam': `Đặt ${primary.palaceName} (${primary.branchVi}) trong tổng hòa tam phương giúp đọc rõ mức tương hợp thực chất thay vì đánh giá qua một ngôi sao đơn lẻ.`,
      'theo-nam': `Trên trục cung hạn ${primary.palaceName} (${primary.branchVi}), độ thuận hay gắt trong năm phụ thuộc vào cán cân cát – sát hội chiếu tại thời điểm kích hoạt.`,
    };
    sentences.push(zeroRuleNoteByDomain[id]);
  }

  // Chapter 6 (`theo-nam`): weave secondary/distinct multi-layer Tứ Hóa collision into Interactions (skip Lộc Tồn/Địa Không in Bắc Phái, and record fingerprint to avoid Timing echo!)
  if (id === 'theo-nam' && spine.sihuaCollisions.length > 0) {
    const validCollisions = isBacPhai
      ? spine.sihuaCollisions.filter((c) => !/Lộc Tồn|Địa Không|Địa Kiếp/i.test(c.summaryVi))
      : spine.sihuaCollisions;
    const interCollision =
      validCollisions.find((c) => c.kind === 'khoa_giai' || c.kind === 'song_loc' || c.kind === 'ky_xung') ??
      (validCollisions.some((c) => c.kind === 'dong_can') ? undefined : validCollisions[0]);
    if (interCollision) {
      const colSummary = isBacPhai
        ? interCollision.summaryVi.replace(/Đại Hạn/g, 'Đại Vận')
        : interCollision.summaryVi;
      const colLabel = isBacPhai
        ? interCollision.labelVi.replace(/Đại Hạn/g, 'Đại Vận')
        : interCollision.labelVi;
      chapterLedger.emittedFingerprints.add(fingerprintText(interCollision.summaryVi));
      chapterLedger.emittedFingerprints.add(fingerprintText(colSummary));
      chapterLedger.emittedRuleIds.add(`collision:${interCollision.kind}`);
      sentences.push(trimClauseToWordBudget(colSummary, 44));
      if (highlights.length < 3) {
        highlights.push(
          ensureSentence(
            isBacPhai
              ? `Phi Hóa đa tầng: ${colLabel}`
              : `Tương tác Tứ Hóa đa tầng: ${colLabel}`,
          ),
        );
      }
    }
  }

  if (toanThuNotesVi && toanThuNotesVi.length > 0) {
    const cleanNote = sanitizeConsumerProse(toanThuNotesVi[0]!);
    if (cleanNote) {
      sentences.push(trimClauseToWordBudget(`Đối chiếu dị bản: ${cleanNote}`, 24));
    }
  }

  // Ensure 2–3 concise, chart-specific, NON-ECHO structural highlights (ZERO Tuần/Triệt in bac-phai-phi-tinh!)
  if (highlights.length < 2 && primary) {
    if (!isBacPhai && (primary.tuanTrung || primary.trietLo)) {
      highlights.push(
        `Tiết chế bản cung: ${palaceMarkLabel(primary)} án ngữ tại ${primary.palaceName} (${primary.branchVi}).`,
      );
    } else if (primary.voChinhDieu || primary.majorStars.length === 0) {
      highlights.push(
        isBacPhai
          ? `Thế Vô Chính Diệu tại ${primary.palaceName} (${primary.branchVi}) — đối cung xung chiếu dẫn khí.`
          : `Thế Vô Chính Diệu tại ${primary.palaceName} (${primary.branchVi}) — trọng lực mượn chiếu từ đối cung.`,
      );
    } else {
      highlights.push(
        `${isBacPhai ? 'Tinh hệ gốc' : 'Trọng tâm'} ${primary.palaceName} (${primary.branchVi}): ${primary.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')}.`,
      );
    }
  }
  if (highlights.length < 2 && tp?.opposite && !priorChapterRef) {
    const oppDirect = tp.opposite.directMajorStarsVi
      .map((s) => (isBacPhai ? stripBrightnessForBacPhai(s) : localizeRawBrightnessInProse(s, silo)))
      .join(' – ');
    highlights.push(
      `${isBacPhai ? 'Đối cung xung chiếu' : 'Trục đối chiếu'} ${tp.opposite.palaceName} (${tp.opposite.branchVi}): ${tp.opposite.voChinhDieu ? 'Vô Chính Diệu' : oppDirect}.`,
    );
  }
  if (highlights.length < 2 && primary && priorChapterRef && spine.activeLuuNienPalace) {
    highlights.push(
      `Lưu Niên ${targetYear ?? ''} kích hoạt cung ${spine.activeLuuNienPalace.palaceName} (${spine.activeLuuNienPalace.branchVi}).`,
    );
  }

  const interWordBudget = id === 'tai-dien'
    ? (isBacPhai ? 50 : 74)
    : id === 'theo-nam'
      ? (isBacPhai ? 48 : 62)
      : id === 'ban-than'
        ? (isBacPhai ? 48 : 66)
        : id === 'tinh-cam'
          ? (isBacPhai ? 58 : 90)
          : (isBacPhai ? 52 : 80);
  const hasTuTheHighlight = highlights.some((h) => /Tứ thế|sinh nhập|sinh xuất|khắc nhập|khắc xuất/i.test(h));
  const orderedHighlights =
    hasTuTheHighlight
      ? [
          ...highlights.filter((h) => /Tứ thế|sinh nhập|sinh xuất|khắc nhập|khắc xuất/i.test(h)),
          ...highlights.filter((h) => !/Tứ thế|sinh nhập|sinh xuất|khắc nhập|khắc xuất/i.test(h)),
        ]
      : highlights;
  const maxHighlightsCount =
    isBacPhai && id !== 'tinh-cam'
      ? 1
      : silo === 'nam-phai'
        ? 2
        : 3;
  return {
    id: `${id}-interactions`,
    kind: 'interactions',
    headingVi: getInteractionsHeading(id, silo),
    bodyVi: trimInteractionsPreservingAnchors(sentences, interWordBudget),
    ...(orderedHighlights.length > 0
      ? { highlightsVi: orderedHighlights.slice(0, maxHighlightsCount).map((h) => trimClauseToWordBudget(h, isBacPhai ? 18 : 22)) }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// Layer 4: Section 3 — Multi-Layer Timing (Deep in Ch 6; Crisp Distinct
//          Axis Intersections in Ch 1–4 — ZERO 5x Copy-Paste!)
// ---------------------------------------------------------------------------

const PALACE_DAI_HAN_SPHERE_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'tự định vị bản thân',
  'Phụ Mẫu': 'gia đình, thầy cô và nề nếp rèn luyện',
  'Phúc Đức': 'đời sống tinh thần và hậu thuẫn dòng họ',
  'Điền Trạch': 'nhà cửa và tài sản nền',
  'Quan Lộc': 'vị thế chuyên môn và sự nghiệp',
  'Nô Bộc': 'cộng sự, đối tác và giao tế',
  'Thiên Di': 'môi trường bên ngoài và dịch chuyển',
  'Tật Ách': 'nhịp sinh hoạt và sức bền',
  'Tài Bạch': 'dòng tiền và tích lũy',
  'Tử Tức': 'thế hệ sau và hướng lập nghiệp hay sáng tác mới',
  'Phu Thê': 'tình cảm và cam kết gia đạo',
  'Huynh Đệ': 'anh em, đồng đội và chia sẻ nguồn lực',
};

const PALACE_DAI_HAN_SPHERE_VARIANTS_VI: Readonly<Record<string, readonly [string, string, string]>> = {
  'Mệnh': ['định vị bản thân', 'trục cốt cách cá nhân', 'nội lực bản mệnh'],
  'Phụ Mẫu': ['gia đình và bậc tiền bối', 'nền nếp học hỏi từ bề trên', 'hậu phương gia tộc'],
  'Phúc Đức': ['đời sống tinh thần', 'nền phúc ấm dòng họ', 'sự an định nội tâm'],
  'Điền Trạch': ['chuyện an cư và cơ ngơi', 'tài sản cố định', 'không gian gia trạch'],
  'Quan Lộc': ['đường sự nghiệp', 'vị thế chuyên môn', 'công danh sự nghiệp'],
  'Nô Bộc': ['mạng lưới cộng sự', 'quan hệ đối tác đồng hành', 'giao tế và hợp tác'],
  'Thiên Di': ['bối cảnh đối ngoại', 'nhịp dịch chuyển bên ngoài', 'môi trường xã hội'],
  'Tật Ách': ['nếp sinh hoạt thường nhật', 'độ bền nhịp sống', 'giờ giấc điều độ'],
  'Tài Bạch': ['mạch thu – chi', 'nguồn lực tài chính', 'kỷ luật tích lũy'],
  'Tử Tức': ['lớp kế cận và dự án ươm mầm', 'hướng sáng tác – lập nghiệp mới', 'việc chăm lo thế hệ sau'],
  'Phu Thê': ['đời sống gia đạo', 'cam kết lứa đôi', 'hòa khí tình cảm'],
  'Huynh Đệ': ['mối gắn kết anh em', 'nhịp đồng đội ngang hàng', 'sự chia sẻ nguồn lực'],
};

function getPalaceSpherePhrase(
  palaceName: string,
  chapterId: CoreChapterDomain | 'tat-ach',
  useShort = false,
): string {
  if (!useShort && chapterId === 'ban-than') {
    return PALACE_DAI_HAN_SPHERE_VI[palaceName] ?? `mảng ${palaceName}`;
  }
  const pool = PALACE_DAI_HAN_SPHERE_VARIANTS_VI[palaceName];
  if (!pool) return `mảng ${palaceName}`;
  const slotByChapter: Readonly<Record<CoreChapterDomain | 'tat-ach', number>> = {
    'ban-than': 0,
    nghe: 0,
    'tai-dien': 1,
    'tinh-cam': 2,
    'tat-ach': 1,
    'theo-nam': 2,
  };
  return pool[slotByChapter[chapterId] % pool.length]!;
}

function describeDaiHanImpactOnDomain(
  id: CoreChapterDomain,
  dhPalace: TopicPalaceInput,
  focus: TopicPalaceInput,
  lifeStage: LifeStageId,
  subjectLabel: string,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const diff = (((dhPalace.branchIndex - focus.branchIndex) % 12) + 12) % 12;
  const dhSphere = getPalaceSpherePhrase(dhPalace.palaceName, id);
  const dhStarPhrase =
    !dhPalace.voChinhDieu && dhPalace.majorStars.length > 0
      ? ` mang sắc thái ${dhPalace.majorStars.map((s) => s.name).join(' – ')}`
      : '';

  if (diff === 0) {
    const verb =
      id === 'nghe'
        ? `nhập thẳng cung Quan Lộc, đưa sự nghiệp lên tuyến đầu và kích hoạt trực diện ${dhStarPhrase ? `thế sao ${dhPalace.majorStars.map((s) => s.name).join(' – ')}` : 'bố cục bản cung'}`
        : id === 'tai-dien'
          ? `nhập thẳng trục ${focus.palaceName}, khiến dòng tiền và quyết định tài sản bước vào giai đoạn chuyển dịch rõ rệt`
          : id === 'tinh-cam'
            ? lifeStage === 'youth'
              ? 'nhập thẳng cung Phu Thê, đặt chuyện tình cảm và tiêu chuẩn chọn người đồng hành thành trọng tâm rõ nét của chặng tuổi trẻ'
              : 'nhập thẳng cung Phu Thê, đưa đời sống tình cảm và cam kết gia đạo lên tuyến đầu suốt chặng 10 năm'
            : `nhập thẳng cung ${focus.palaceName}, kích hoạt trực diện các sao tọa thủ và tạo bước chuyển rõ cho trục này`;
    return `${subjectLabel} ${verb}.`;
  }
  if (diff === 6) {
    const verb =
      id === 'nghe'
        ? `xung chiếu trực diện từ ${dhPalace.palaceName} sang Quan Lộc, tạo sức đẩy đổi mới từ ${dhSphere}`
        : id === 'tai-dien'
          ? `xung chiếu từ đối cung sang ${focus.palaceName}, khiến nguồn thu – chi chịu lực kéo rõ từ ${dhSphere}`
          : id === 'tinh-cam'
            ? `xung chiếu thẳng vào Phu Thê, đòi hỏi giữ độ minh bạch trước tác động từ ${dhSphere}`
            : `xung chiếu trực diện về ${focus.palaceName}, kéo trục này vận động mạnh dưới ảnh hưởng của ${dhSphere}`;
    return `${subjectLabel} ${verb}.`;
  }
  if (diff === 4 || diff === 8) {
    if (isBacPhai) {
      return `${subjectLabel} liên đới qua trục cung vị đối ứng và mạch Phi Tứ Hóa với ${focus.palaceName}, kéo theo nhịp vận từ ${dhSphere}.`;
    }
    return `${subjectLabel} đứng thế tam hợp với ${focus.palaceName}, tiếp nhịp gián tiếp qua ${dhSphere}.`;
  }

  // Indirect Đại Vận: concretely explain what THIS active Đại Vận palace actually means for THIS chapter's domain & lifeStage!
  switch (id) {
    case 'ban-than':
      if (lifeStage === 'youth') {
        return `${subjectLabel} hướng trọng tâm 10 năm tuổi trẻ về ${dhSphere}, giúp bản mệnh rèn nền kỷ luật thay vì vội tự bước.`;
      }
      if (lifeStage === 'mature') {
        return `${subjectLabel}${dhStarPhrase} đặt trọng lực hậu vận vào ${dhSphere}, đưa trục Mệnh sang nhịp điều phối điềm tĩnh.`;
      }
      return `${subjectLabel}${dhStarPhrase} kéo sự chú ý của chặng 10 năm về ${dhSphere}, tác động gián tiếp lên cách phân bổ nội lực.`;
    case 'nghe':
      if (lifeStage === 'youth') {
        return `${subjectLabel} dồn lực vào ${dhSphere}, nên đường nghề thuận nhất ở khâu học việc bài bản và chọn người dẫn đường.`;
      }
      if (lifeStage === 'mature') {
        return `${subjectLabel}${dhStarPhrase} xoay quanh ${dhSphere}, giúp kinh nghiệm Quan Lộc chuyển sang vai trò cố vấn hoặc kết nối cộng sự.`;
      }
      return `${subjectLabel}${dhStarPhrase} đặt trọng tâm 10 năm vào ${dhSphere}, nhắc sắp xếp nhịp sự nghiệp ở Quan Lộc thật gọn để tránh chồng ưu tiên.`;
    case 'tai-dien':
      if (lifeStage === 'youth') {
        return `${subjectLabel} lấy ${dhSphere} làm chủ đề chính, nên tài chính thiên về học quản trị dòng tiền nhỏ và tích lũy kỷ luật từ sớm.`;
      }
      if (lifeStage === 'mature') {
        return `${subjectLabel}${dhStarPhrase} tập trung vào ${dhSphere}, gợi hướng giữ nền tài sản thanh khoản gọn để phục vụ an toàn dài hạn.`;
      }
      return `${subjectLabel}${dhStarPhrase} dồn lực vào ${dhSphere}, vì vậy kế hoạch dòng tiền và điền sản cần chừa biên độ rõ cho mảng này.`;
    case 'tinh-cam':
      if (lifeStage === 'youth') {
        return `${subjectLabel} đưa ${dhSphere} lên ưu tiên của tuổi trẻ, dựng nền tự chủ trước khi bước vào cam kết tình cảm sâu hơn.`;
      }
      if (lifeStage === 'mature') {
        return `${subjectLabel}${dhStarPhrase} mở rộng sự quan tâm sang ${dhSphere}, giữ không khí gia đạo đi theo nhịp nhẹ nhàng và sẻ chia.`;
      }
      return `${subjectLabel}${dhStarPhrase} kéo nhiều quỹ thời gian sang ${dhSphere}, nhắc hai phía chủ động thống nhất lịch sinh hoạt chung.`;
    case 'theo-nam':
      return `${subjectLabel}${dhStarPhrase} định hình chủ đề lớn xoay quanh ${dhSphere}.`;
  }
}

function describeAnnualPalaceShift(
  id: CoreChapterDomain,
  lnPalace: TopicPalaceInput | undefined,
  thPalace: TopicPalaceInput | undefined,
  focus: TopicPalaceInput | undefined,
  yearTag: string,
  silo: ReadingSiloId = 'nam-phai',
  targetYear?: number,
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const yNum = targetYear ? `năm ${targetYear}` : yearTag;
  const lnShort = lnPalace ? `Lưu Niên tại ${lnPalace.palaceName} (${lnPalace.branchVi})` : '';
  const thShort =
    !isBacPhai && thPalace && thPalace.branchIndex !== lnPalace?.branchIndex
      ? `phối Tiểu Hạn ${thPalace.palaceName} (${thPalace.branchVi})`
      : !isBacPhai && thPalace
        ? `trùng Tiểu Hạn tại ${thPalace.branchVi}`
        : '';
  if (!lnShort && !thShort) return '';

  if (!focus || !lnPalace) {
    return ensureSentence(`Bước vào ${yNum}, ${[lnShort, thShort].filter(Boolean).join(' ')}`);
  }
  const diff = (((lnPalace.branchIndex - focus.branchIndex) % 12) + 12) % 12;
  const lnSphere = getPalaceSpherePhrase(lnPalace.palaceName, id, id !== 'ban-than');
  const focusLeadStar = !focus.voChinhDieu && focus.majorStars[0]?.name ? focus.majorStars[0]!.name : focus.palaceName;
  const variant = (focus.branchIndex + lnPalace.branchIndex) % 3;

  if (id === 'ban-than' && !isBacPhai) {
    const thClause = thPalace ? `, Tiểu Hạn đi qua cung ${thPalace.palaceName} (${thPalace.branchVi})` : '';
    const banThanOpens = [
      `Sang ${yNum}, Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})${thClause}, nhắc bản mệnh rà lại nhịp sống quanh ${focusLeadStar}`,
      `Bước vào ${yNum}, Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})${thClause}, tạo điểm soi lại thế đứng của ${focusLeadStar}`,
      `Trong ${yNum}, Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})${thClause}, giúp bản mệnh cân lại nhịp đi quanh ${focusLeadStar}`,
    ];
    return ensureSentence(banThanOpens[variant]!);
  }
  if (diff === 0) {
    return ensureSentence(
      `Vào ${yNum}, ${lnShort} chạm thẳng ${focus.palaceName} nên mọi quyết định ở mảng này nhạy hơn hẳn thường lệ`,
    );
  }
  if (diff === 6) {
    return ensureSentence(
      `Trong ${yNum}, ${lnShort} xung chiếu thẳng vào ${focus.palaceName}, tạo lực thúc đẩy đổi nhịp từ hoàn cảnh bên ngoài`,
    );
  }
  if (diff === 4 || diff === 8) {
    return ensureSentence(
      isBacPhai
        ? `Trong ${yNum}, ${lnShort} liên đới qua trục đối ứng với ${focus.palaceName}, kéo theo nhịp điều chỉnh gián tiếp`
        : `Vào ${yNum}, ${lnShort} đứng thế tam hợp với ${focus.palaceName}, tiếp lực xoay chuyển qua ${lnSphere}`,
    );
  }

  // Domain-distinct, chart-varied 1-line transit hooks for Ch 1–4 (ZERO cross-chart clones!)
  switch (id) {
    case 'ban-than': {
      const lines = [
        `Sang ${yNum}, ${lnShort} hướng sự chú ý về ${lnSphere}, tạo độ lùi để rà lại nhịp sống quanh ${focusLeadStar}`,
        `Trong ${yNum}, ${lnShort} kéo tâm trí nghiêng sang ${lnSphere}, giúp bản mệnh điều tiết sức bền quanh ${focusLeadStar}`,
        `Bước vào ${yNum}, ${lnShort} mở thêm tương tác ở ${lnSphere}, nhắc giữ vững trục cốt lõi của ${focusLeadStar}`,
      ];
      return ensureSentence(lines[variant]!);
    }
    case 'nghe': {
      const lines = [
        `Ở chặng ${yNum}, ${lnShort} mở thêm cọ xát từ ${lnSphere}, nhắc đường nghề bám chắc sở trường ${focusLeadStar} thay vì dàn trải`,
        `Trong nhịp ${yNum}, ${lnShort} kéo thêm yêu cầu phối hợp từ ${lnSphere}, đòi hỏi công việc nơi Quan Lộc giữ vững mũi nhọn ${focusLeadStar}`,
        `Bước sang ${yNum}, ${lnShort} tạo độ chuyển qua ${lnSphere}, thuận cho việc củng cố uy tín nghề nghiệp của ${focusLeadStar}`,
      ];
      return ensureSentence(lines[variant]!);
    }
    case 'tai-dien': {
      const lines = [
        `Trong ${yNum}, ${lnShort} kéo dòng chi tiêu và quan tâm sang ${lnSphere}, nên trục Tài – Điền cần giữ chắc vốn gốc và tránh xuống tiền theo phong trào`,
        `Bước vào ${yNum}, ${lnShort} hướng nguồn lực về ${lnSphere}, nhắc trục Tài – Điền rạch ròi giữa khoản tích sản lõi với phần chi xoay vòng`,
        `Ở nhịp ${yNum}, ${lnShort} tạo phát sinh quanh ${lnSphere}, nên chuyện tiền bạc và nhà đất cần giữ kỷ luật đều tay`,
      ];
      return ensureSentence(lines[variant]!);
    }
    case 'tinh-cam': {
      const lines = [
        `Vào ${yNum}, khi ${lnShort} kéo bận rộn về ${lnSphere}, hai phía càng cần chừa thời gian trò chuyện đều đặn để giữ ấm mạch ${focusLeadStar}`,
        `Trong nhịp ${yNum}, ${lnShort} phân bổ thêm tâm sức sang ${lnSphere}, nhắc đôi bên chủ động giữ nhịp chia sẻ quanh ${focusLeadStar}`,
        `Sang ${yNum}, ${lnShort} mở rộng mối bận tâm về ${lnSphere}, nên sự lắng nghe đều đặn là điểm giữ hòa khí cho ${focusLeadStar}`,
      ];
      return ensureSentence(lines[variant]!);
    }
    case 'theo-nam':
      return ensureSentence(
        `Trong ${yearTag}, ${[lnShort, thShort].filter(Boolean).join(', ')} tạo điểm xoay quanh ${lnSphere}`,
      );
  }
}

const LUU_LOC_TON_BY_STEM: Readonly<Record<string, number>> = {
  Giáp: 2,
  Ất: 3,
  Bính: 5,
  Đinh: 6,
  Mậu: 5,
  Kỷ: 6,
  Canh: 8,
  Tân: 9,
  Nhâm: 11,
  Quý: 0,
};

const BRANCH_VI_LIST: readonly string[] = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
];

function resolveYearStemAndBranch(
  yearCanChiVi: string | undefined,
  targetYear: number | undefined,
): { readonly stem?: string; readonly branchIndex?: number; readonly branchVi?: string } {
  const parts = (yearCanChiVi ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const bIdx = BRANCH_VI_LIST.indexOf(parts[1]!);
    if (bIdx >= 0) {
      return { stem: parts[0]!, branchIndex: bIdx, branchVi: parts[1]! };
    }
  }
  if (typeof targetYear === 'number' && Number.isFinite(targetYear)) {
    const stem = HEAVENLY_STEMS_VI_ORDER[(((targetYear - 4) % 10) + 10) % 10]!;
    const branchIndex = (((targetYear - 4) % 12) + 12) % 12;
    return { stem, branchIndex, branchVi: BRANCH_VI_LIST[branchIndex]! };
  }
  return {};
}

function buildLuuDongTinhAndCollisionsSentence(params: {
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly lnPalace?: TopicPalaceInput | undefined;
  readonly yearCanChiVi?: string | undefined;
  readonly targetYear?: number | undefined;
}): string {
  const { allPalaces, lnPalace, yearCanChiVi, targetYear } = params;
  if (allPalaces.length < 12) return '';
  const { stem, branchIndex } = resolveYearStemAndBranch(yearCanChiVi, targetYear);
  if (!stem || branchIndex === undefined) return '';

  const locBranch = LUU_LOC_TON_BY_STEM[stem];
  if (locBranch === undefined) return '';
  const kinhBranch = (locBranch + 1) % 12;
  const daBranch = (locBranch + 11) % 12;
  const maByMod4: Readonly<Record<number, number>> = { 2: 8, 0: 2, 1: 11, 3: 5 };
  const maBranch = maByMod4[branchIndex % 4]!;
  const tangBranch = (branchIndex + 2) % 12;
  const hoBranch = (branchIndex + 8) % 12;

  const palOf = (b: number) => findPalaceByBranch(allPalaces, b);
  const locP = palOf(locBranch);
  const kinhP = palOf(kinhBranch);
  const daP = palOf(daBranch);
  const maP = palOf(maBranch);
  const tangP = palOf(tangBranch);
  const hoP = palOf(hoBranch);

  const hasNatalStar = (p: TopicPalaceInput | undefined, name: string): boolean =>
    Boolean(p && p.minorStars.some((s) => s.name === name));

  const collisions: string[] = [];
  if (hasNatalStar(kinhP, 'Kình Dương')) {
    collisions.push(`Kình trùng Kình (${kinhP!.palaceName} – ${kinhP!.branchVi})`);
  }
  if (hasNatalStar(daP, 'Đà La')) {
    collisions.push(`Đà trùng Đà (${daP!.palaceName} – ${daP!.branchVi})`);
  }
  if (hasNatalStar(maP, 'Thiên Mã')) {
    collisions.push(`Mã trùng Mã (${maP!.palaceName} – ${maP!.branchVi})`);
  }
  if (hasNatalStar(locP, 'Lộc Tồn')) {
    collisions.push(`Lộc trùng Lộc (${locP!.palaceName} – ${locP!.branchVi})`);
  }
  if (lnPalace && (lnPalace.trietLo || lnPalace.tuanTrung)) {
    const mark = lnPalace.trietLo && lnPalace.tuanTrung ? 'Tuần – Triệt' : lnPalace.trietLo ? 'Triệt Lộ' : 'Tuần Trung';
    collisions.push(`${mark} án ngữ cung Lưu Niên ${lnPalace.palaceName} (${lnPalace.branchVi})`);
  }

  const fmt = (p: TopicPalaceInput | undefined) => (p ? `${p.palaceName} (${p.branchVi})` : '');
  const colTail = collisions.length > 0 ? `; gặp ${joinListVi(collisions)}` : '';
  return ensureSentence(
    `Lưu Động Tinh ${targetYear ?? ''} an Lưu Lộc Tồn ${fmt(locP)}, Lưu Thiên Mã ${fmt(maP)}, Lưu Kình Dương ${fmt(kinhP)}, Lưu Đà La ${fmt(daP)}, Lưu Tang Môn – Lưu Bạch Hổ ${fmt(tangP)} – ${fmt(hoP)}${colTail}`,
  );
}

function buildSeasonalLuuNguyetSentence(params: {
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly dhPalace?: TopicPalaceInput | undefined;
  readonly lnPalace?: TopicPalaceInput | undefined;
  readonly spine: ChartNarrativeSpineV2;
  readonly targetYear?: number | undefined;
  readonly silo: ReadingSiloId;
}): string {
  const { allPalaces, dhPalace, lnPalace, spine, targetYear, silo } = params;
  if (allPalaces.length < 12) return '';

  const SEASONS: ReadonlyArray<{ readonly label: string; readonly branches: readonly number[] }> = [
    { label: 'Xuân (Dần–Mão–Thìn)', branches: [2, 3, 4] },
    { label: 'Hạ (Tỵ–Ngọ–Mùi)', branches: [5, 6, 7] },
    { label: 'Thu (Thân–Dậu–Tuất)', branches: [8, 9, 10] },
    { label: 'Đông (Hợi–Tý–Sửu)', branches: [11, 0, 1] },
  ];
  const seasonForBranch = (b: number | undefined): { readonly label: string; readonly branches: readonly number[] } | undefined =>
    b !== undefined ? SEASONS.find((s) => s.branches.includes(((b % 12) + 12) % 12)) : undefined;

  const locNode = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc')
    ?? spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
  const kyNode = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ')
    ?? spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');

  const openBranch = locNode?.branchIndex ?? dhPalace?.branchIndex;
  const tightBranch = kyNode?.branchIndex ?? lnPalace?.branchIndex;
  const openSeason = seasonForBranch(openBranch) ?? SEASONS[0]!;
  let tightSeason = seasonForBranch(tightBranch) ?? SEASONS[1]!;
  if (tightSeason.label === openSeason.label) {
    tightSeason = seasonForBranch(lnPalace?.branchIndex) ?? SEASONS.find((s) => s.label !== openSeason.label) ?? SEASONS[2]!;
  }
  const openPal = openBranch !== undefined ? findPalaceByBranch(allPalaces, openBranch) : dhPalace;
  const tightPal = tightBranch !== undefined ? findPalaceByBranch(allPalaces, tightBranch) : lnPalace;

  const openReason = locNode && openPal
    ? `qua ${openPal.palaceName} (${openPal.branchVi}, ${locNode.starName} Hóa Lộc)`
    : openPal
      ? `qua ${openPal.palaceName} (${openPal.branchVi})`
      : '';
  const tightReason = kyNode && tightPal
    ? `chạm ${tightPal.palaceName} (${tightPal.branchVi}, ${kyNode.starName} Hóa Kỵ)`
    : tightPal
      ? `chạm ${tightPal.palaceName} (${tightPal.branchVi})`
      : '';

  if (silo === 'bac-phai-phi-tinh') {
    return ensureSentence(
      `Lưu Nguyệt ${targetYear ?? ''}: mùa ${openSeason.label} thuận mở việc ${openReason}; mùa ${tightSeason.label} ${tightReason} nên giữ gọn bước đi`,
    );
  }
  return ensureSentence(
    `Lưu Nguyệt ${targetYear ?? ''}: mùa ${openSeason.label} thuận đẩy việc ${openReason}; mùa ${tightSeason.label} ${tightReason} nên giữ gốc, tránh vội`,
  );
}

function buildBacPhaiChapterTimingBody(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly spine: ChartNarrativeSpineV2;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
  readonly dhPalace?: TopicPalaceInput | undefined;
  readonly lnPalace?: TopicPalaceInput | undefined;
  readonly ageSpan: string;
  readonly year?: number | undefined;
}): string {
  const { id, palaces, allPalaces, spine, timing, palaceAgeByBranch, bacPhaiContext, dhPalace, lnPalace, ageSpan, year } = params;
  const focus = palaces[0];
  if (!focus || allPalaces.length < 12) return '';

  const dhStem =
    timing?.daiHanStemVi ??
    spine.daiHanStemVi ??
    (dhPalace ? palaceAgeByBranch?.[dhPalace.branchIndex]?.stemVi ?? derivePalaceStemVi(dhPalace.branchIndex, bacPhaiContext, spine) : undefined);
  const lnStem =
    spine.luuNienStemVi ??
    (timing?.yearCanChiVi ? timing.yearCanChiVi.trim().split(/\s+/)[0] : undefined) ??
    (typeof year === 'number' ? HEAVENLY_STEMS_VI_ORDER[(((year - 4) % 10) + 10) % 10] : undefined);

  const TRANSFORMS: readonly ('Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ')[] = [
    'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ',
  ];

  interface ResolvedPhiHit {
    readonly layer: 'dh' | 'ln';
    readonly stem: string;
    readonly starName: string;
    readonly transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
    readonly palace: TopicPalaceInput;
  }

  const resolveLayerAll = (
    layer: 'dh' | 'ln',
    stem: string | undefined,
    spineList: readonly ReadingSihuaTransformInput[],
  ): ResolvedPhiHit[] => {
    const out: ResolvedPhiHit[] = [];
    const tuple = stem ? BAC_PHAI_SIHUA_BY_STEM[stem.trim()] : undefined;
    for (let i = 0; i < 4; i++) {
      const tr = TRANSFORMS[i]!;
      const fromSpine = spineList.find((t) => t.transformVi === tr && t.branchIndex !== undefined);
      if (fromSpine && fromSpine.branchIndex !== undefined) {
        const pal = findPalaceByBranch(allPalaces, fromSpine.branchIndex);
        if (pal) {
          out.push({ layer, stem: stem ?? '', starName: fromSpine.starName, transform: tr, palace: pal });
          continue;
        }
      }
      const starName = tuple?.[i];
      if (!starName) continue;
      const pal = allPalaces.find(
        (p) =>
          p.majorStars.some((s) => starNameMatchesBacPhai(s.name, starName)) ||
          p.minorStars.some((s) => starNameMatchesBacPhai(s.name, starName)),
      );
      if (pal) {
        const exactName = [...pal.majorStars, ...pal.minorStars].find((s) => starNameMatchesBacPhai(s.name, starName))?.name ?? starName;
        out.push({ layer, stem: stem ?? '', starName: exactName, transform: tr, palace: pal });
      }
    }
    return out;
  };

  const dhAll = resolveLayerAll('dh', dhStem, spine.daiHanSihua);
  const lnAll = resolveLayerAll('ln', lnStem, spine.luuNienSihua);

  const chapterFocusPalaces =
    id === 'tai-dien'
      ? [focus, allPalaces.find((p) => p.palaceName === 'Điền Trạch')].filter((p): p is TopicPalaceInput => Boolean(p))
      : [focus];
  const focusBranches = new Set(chapterFocusPalaces.map((p) => p.branchIndex));
  const oppBranches = new Set(chapterFocusPalaces.map((p) => getXungChieuIndex(p.branchIndex)));
  const lnc = bacPhaiContext?.laiNhanCung;

  const describeCollisionTag = (hit: ResolvedPhiHit): string => {
    const tags: string[] = [];
    const bmInPalace = spine.banMenhSihua.find((b) => b.branchIndex === hit.palace.branchIndex);
    if (bmInPalace) {
      if (hit.transform === 'Hóa Lộc' && bmInPalace.transformVi === 'Hóa Kỵ') {
        tags.push(`giao chiến cùng ${bmInPalace.starName} Hóa Kỵ Sinh Niên`);
      } else if (hit.transform === 'Hóa Kỵ' && bmInPalace.transformVi === 'Hóa Lộc') {
        tags.push(`tạo thế Lộc–Kỵ giao chiến cùng ${bmInPalace.starName} Hóa Lộc Sinh Niên`);
      } else if (hit.transform === 'Hóa Kỵ' && bmInPalace.transformVi === 'Hóa Kỵ') {
        tags.push(`hình thành Song Kỵ cùng ${bmInPalace.starName} Sinh Niên`);
      } else if (hit.transform === 'Hóa Lộc' && bmInPalace.transformVi === 'Hóa Lộc') {
        tags.push(`tạo thế điệp Lộc cùng ${bmInPalace.starName} Sinh Niên`);
      }
    }
    const selfHit = (bacPhaiContext?.selfTransforms ?? []).find(
      (st) => st.branchIndex === hit.palace.branchIndex && Boolean(st.starName),
    );
    if (selfHit && tags.length === 0) {
      const kLabel = selfHit.kind === 'huong_tam' ? 'hướng tâm' : 'ly tâm';
      const hoaShort = selfHit.transform.replace(/^Hóa\s+/i, '');
      tags.push(`kích động trực diện thế Tự Hóa ${hoaShort} (${kLabel}) sẵn có trên sao ${selfHit.starName}`);
    }
    if (hit.transform === 'Hóa Kỵ') {
      const oppP = findPalaceByBranch(allPalaces, getXungChieuIndex(hit.palace.branchIndex));
      if (oppP && focusBranches.has(oppP.branchIndex)) {
        const lncNote = lnc && lnc.primaryBranchIndex === oppP.branchIndex ? 'Lai Nhân Cung ' : '';
        tags.push(`xung thẳng ${lncNote}${oppP.palaceName} (${oppP.branchVi})`);
      }
    }
    return tags.length > 0 ? ` — ${tags[0]}` : '';
  };

  const pickRelevantHit = (list: readonly ResolvedPhiHit[]): ResolvedPhiHit | undefined => {
    const direct =
      list.find((h) => focusBranches.has(h.palace.branchIndex) && (h.transform === 'Hóa Kỵ' || h.transform === 'Hóa Lộc')) ??
      list.find((h) => focusBranches.has(h.palace.branchIndex));
    if (direct) return direct;
    const oppKy = list.find((h) => oppBranches.has(h.palace.branchIndex) && h.transform === 'Hóa Kỵ');
    if (oppKy) return oppKy;
    return list.find((h) => oppBranches.has(h.palace.branchIndex));
  };

  const dhHit = pickRelevantHit(dhAll);
  const lnHit = pickRelevantHit(lnAll);
  const sents: string[] = [];

  const dhNameTag = dhPalace
    ? `Đại Vận${ageSpan} tại ${dhPalace.palaceName} (${dhStem ? `${dhStem} ` : ''}${dhPalace.branchVi})`
    : `Đại Vận${ageSpan}${dhStem ? ` can ${dhStem}` : ''}`;

  if (dhHit) {
    const relVerb = focusBranches.has(dhHit.palace.branchIndex)
      ? `nhập thẳng ${dhHit.palace.palaceName} (${dhHit.palace.branchVi})`
      : `nhập ${dhHit.palace.palaceName} (${dhHit.palace.branchVi}) chiếu sang ${focus.palaceName}`;
    sents.push(
      ensureSentence(
        `Trên tầng 10 năm, ${dhNameTag} phi ${dhHit.starName} ${dhHit.transform} ${relVerb}${describeCollisionTag(dhHit)}`,
      ),
    );
  } else {
    const dhLoc = dhAll.find((h) => h.transform === 'Hóa Lộc');
    const dhKy = dhAll.find((h) => h.transform === 'Hóa Kỵ');
    const leadDhPhi = [
      dhLoc ? `${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palace.palaceName}` : '',
      dhKy ? `${dhKy.starName} Hóa Kỵ nhập ${dhKy.palace.palaceName}` : '',
    ].filter(Boolean).join(', đồng thời ');
    sents.push(
      ensureSentence(
        `${dhNameTag} đặt Thể vận ở ${dhPalace?.palaceName ?? 'cung vận'}${leadDhPhi ? ` (${leadDhPhi})` : ''}, chuyển lực gián tiếp sang trục ${focus.palaceName} qua dây chuyền Phi Tứ Hóa`,
      ),
    );
  }

  const lnPrefix = `Tầng Lưu Niên ${year ?? ''}${lnStem ? ` (can ${lnStem})` : ''}${lnPalace ? ` đóng tại ${lnPalace.palaceName} (${lnPalace.branchVi})` : ''}`;
  if (lnHit) {
    const relVerb = focusBranches.has(lnHit.palace.branchIndex)
      ? `nhập thẳng ${lnHit.palace.palaceName} (${lnHit.palace.branchVi})`
      : `nhập ${lnHit.palace.palaceName} (${lnHit.palace.branchVi}) chiếu về ${focus.palaceName}`;
    sents.push(
      ensureSentence(
        `${lnPrefix} phi ${lnHit.starName} ${lnHit.transform} ${relVerb}${describeCollisionTag(lnHit)}`,
      ),
    );
  } else {
    const lnLoc = lnAll.find((h) => h.transform === 'Hóa Lộc');
    const lnKy = lnAll.find((h) => h.transform === 'Hóa Kỵ');
    const phiSummary = [
      lnLoc ? `phi ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palace.palaceName}` : '',
      lnKy ? `phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palace.palaceName}` : '',
    ].filter(Boolean).join(' và ');
    const domainWrap: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': `nhắc bản mệnh nương trục Thể–Dụng để giữ tự chủ suốt năm ${year ?? ''}`,
      nghe: `nên công việc nơi Quan Lộc thuận nhất khi bám mũi nhọn đón Lộc–Khoa`,
      'tai-dien': `nhắc giữ chặt cung Khố và tránh rót vốn vào cung đang chịu mũi Phi Kỵ`,
      'tinh-cam': `đòi hỏi phân định rành mạch công việc với gia đạo khi các mũi Phi Hóa chuyển pha`,
      'theo-nam': `làm rõ điểm tụ Lộc và điểm xung Kỵ trong năm`,
    };
    sents.push(
      ensureSentence(
        `${lnPrefix}${phiSummary ? ` ${phiSummary}` : ''}, ${domainWrap[id]}`,
      ),
    );
  }

  return trimSentenceListToWordBudget(sents, id === 'tinh-cam' ? 82 : 58);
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
  silo: ReadingSiloId = 'nam-phai',
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  if (dv?.labelVi) {
    const ageTag =
      dv.startAge !== undefined && dv.endAge !== undefined
        ? ` (${dv.startAge}–${dv.endAge} tuổi Âm)`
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
    return ensureSentence(
      `${isBacPhai ? 'Song song bên Tứ Trụ' : 'Bên hệ Bát Tự'}, Đại Vận ${dv.labelVi}${ageTag}${godTag}${domainTail}`,
    );
  }
  if (fallbackVi) {
    return ensureSentence(
      `${isBacPhai ? 'Đặt cạnh hệ Tứ Trụ' : 'Song hành bên hệ Bát Tự'}, Đại Vận hiện hành mang khí ${fallbackVi}, giúp đối chiếu nhịp tiến – giữ cho chặng này`,
    );
  }
  return '';
}

/**
 * Verified 10-stem Bắc Phái Phi Tinh Tứ Hóa table (`[Lộc, Quyền, Khoa, Kỵ]`),
 * matching `sovana-kernel`'s `'bac-phai-phi-tinh'` axiom (`Canh` = Dương-Vũ-Âm-Đồng, `Nhâm` = Lương-Tử-Tả Phụ-Vũ).
 */
const BAC_PHAI_SIHUA_BY_STEM: Readonly<Record<string, readonly [string, string, string, string]>> = {
  'Giáp': ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  'Ất': ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  'Bính': ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  'Đinh': ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  'Mậu': ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  'Kỷ': ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  'Canh': ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  'Tân': ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  'Nhâm': ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  'Quý': ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

function starNameMatchesBacPhai(a: string, b: string): boolean {
  const x = a.trim();
  const y = b.trim();
  if (x === y) return true;
  return (x === 'Tả Phù' || x === 'Tả Phụ') && (y === 'Tả Phù' || y === 'Tả Phụ');
}

interface ResolvedBacPhaiTransformNode {
  readonly starName: string;
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
}

function buildBacPhaiAnnualTheDungTraceVi(params: {
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly spine: ChartNarrativeSpineV2;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
  readonly targetYear?: number | undefined;
  readonly dhPalace?: TopicPalaceInput | undefined;
}): readonly string[] {
  const { allPalaces, palaceAgeByBranch, timing, spine, bacPhaiContext, targetYear, dhPalace } = params;
  if (allPalaces.length < 12) return [];

  const SIHUA_IDX: Readonly<Record<'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ', number>> = {
    'Hóa Lộc': 0,
    'Hóa Quyền': 1,
    'Hóa Khoa': 2,
    'Hóa Kỵ': 3,
  };

  const resolveLayerNode = (
    spineList: readonly ReadingSihuaTransformInput[],
    stemVi: string | undefined,
    transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ',
  ): ResolvedBacPhaiTransformNode | undefined => {
    const hit = spineList.find((t) => t.transformVi === transform);
    if (hit && hit.branchIndex !== undefined) {
      const pal = findPalaceByBranch(allPalaces, hit.branchIndex);
      if (pal) {
        return {
          starName: hit.starName,
          branchIndex: pal.branchIndex,
          branchVi: hit.branchVi ?? pal.branchVi,
          palaceName: hit.palaceName ?? pal.palaceName,
        };
      }
    }
    const cleanStem = stemVi?.trim();
    const tuple = cleanStem ? BAC_PHAI_SIHUA_BY_STEM[cleanStem] : undefined;
    const starName = tuple?.[SIHUA_IDX[transform]];
    if (!starName) return undefined;
    const pal = allPalaces.find(
      (p) =>
        p.majorStars.some((s) => starNameMatchesBacPhai(s.name, starName)) ||
        p.minorStars.some((s) => starNameMatchesBacPhai(s.name, starName)),
    );
    if (!pal) return undefined;
    const matchedStar =
      [...pal.majorStars, ...pal.minorStars].find((s) => starNameMatchesBacPhai(s.name, starName))?.name ?? starName;
    return {
      starName: matchedStar,
      branchIndex: pal.branchIndex,
      branchVi: pal.branchVi,
      palaceName: pal.palaceName,
    };
  };

  const bmStem = spine.natalYearStemVi;
  const dhStem =
    timing?.daiHanStemVi ??
    spine.daiHanStemVi ??
    (dhPalace ? palaceAgeByBranch?.[dhPalace.branchIndex]?.stemVi ?? derivePalaceStemVi(dhPalace.branchIndex, bacPhaiContext, spine) : undefined);
  const lnStem =
    spine.luuNienStemVi ??
    (timing?.yearCanChiVi ? timing.yearCanChiVi.trim().split(/\s+/)[0] : undefined);

  const bmLoc = resolveLayerNode(spine.banMenhSihua, bmStem, 'Hóa Lộc');
  const bmKy = resolveLayerNode(spine.banMenhSihua, bmStem, 'Hóa Kỵ');
  const dhLoc = resolveLayerNode(spine.daiHanSihua, dhStem, 'Hóa Lộc');
  const dhKy = resolveLayerNode(spine.daiHanSihua, dhStem, 'Hóa Kỵ');
  const lnLoc = resolveLayerNode(spine.luuNienSihua, lnStem, 'Hóa Lộc');
  const lnKy = resolveLayerNode(spine.luuNienSihua, lnStem, 'Hóa Kỵ');

  const lnc = bacPhaiContext?.laiNhanCung;
  const isLncBranch = (branchIndex: number): boolean =>
    Boolean(lnc && lnc.primaryBranchIndex === branchIndex);

  const out: string[] = [];

  // Sentence (A): Đại Vận stem Hóa Lộc / Hóa Kỵ collisions vs Sinh Niên + dhKy opposite-palace xung
  if (dhLoc || dhKy) {
    const dhLocCols: string[] = [];
    if (dhLoc && bmKy) {
      if (dhLoc.branchIndex === bmKy.branchIndex) {
        dhLocCols.push(`tạo thế Lộc–Kỵ giao chiến cùng ${bmKy.starName} Hóa Kỵ Sinh Niên`);
      } else if (getXungChieuIndex(dhLoc.branchIndex) === bmKy.branchIndex) {
        dhLocCols.push(`tạo thế Lộc–Kỵ đối xung cùng ${bmKy.starName} Hóa Kỵ tại ${bmKy.palaceName}`);
      }
    }
    if (dhLoc && bmLoc && dhLoc.branchIndex === bmLoc.branchIndex && !dhLocCols.some((c) => c.includes('giao chiến'))) {
      dhLocCols.push(`tạo thế điệp Lộc trên ${dhLoc.palaceName}`);
    }

    const dhKyCols: string[] = [];
    if (dhKy && bmLoc) {
      if (dhKy.branchIndex === bmLoc.branchIndex) {
        dhKyCols.push(`gây thế Lộc–Kỵ giao chiến cùng ${bmLoc.starName} Hóa Lộc Sinh Niên`);
      } else if (getXungChieuIndex(dhKy.branchIndex) === bmLoc.branchIndex) {
        dhKyCols.push(`tạo thế Lộc–Kỵ đối xung sang ${bmLoc.palaceName}`);
      }
    }
    if (dhKy && bmKy) {
      if (dhKy.branchIndex === bmKy.branchIndex) {
        const isTamTrung = Boolean(
          lnKy && lnKy.branchIndex === dhKy.branchIndex && starNameMatchesBacPhai(lnKy.starName, dhKy.starName) && starNameMatchesBacPhai(bmKy.starName, dhKy.starName),
        );
        dhKyCols.push(
          isTamTrung
            ? `hình thành thế Tam Trùng Kỵ trên ${dhKy.starName}`
            : `tạo thế Song Kỵ tụ tại bản cung`,
        );
      } else if (getXungChieuIndex(dhKy.branchIndex) === bmKy.branchIndex) {
        dhKyCols.push(`gây thế Kỵ xung cùng ${bmKy.starName} Hóa Kỵ Sinh Niên`);
      }
    }

    const dhLocText = dhLoc
      ? `đưa ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName} (${dhLoc.branchVi})${dhLocCols.length > 0 ? ` — ${dhLocCols[0]}` : ''}`
      : '';
    let dhKyClashText = '';
    if (dhKy) {
      const dhKyOpp = findPalaceByBranch(allPalaces, getXungChieuIndex(dhKy.branchIndex));
      const kyColSuffix = dhKyCols.length > 0 ? ` và ${dhKyCols[0]}` : '';
      if (dhKyOpp) {
        const oppDesc = isLncBranch(dhKyOpp.branchIndex)
          ? `xung trực diện Lai Nhân Cung ${dhKyOpp.palaceName} (${dhKyOpp.branchVi})`
          : isLncBranch(dhKy.branchIndex)
            ? `đóng ngay Lai Nhân Cung ${dhKy.palaceName} (${dhKy.branchVi}) và xung đối cung ${dhKyOpp.palaceName} (${dhKyOpp.branchVi})`
            : `xung trực diện đối cung ${dhKyOpp.palaceName} (${dhKyOpp.branchVi})`;
        dhKyClashText = `${dhKy.starName} Hóa Kỵ tại ${dhKy.palaceName} (${dhKy.branchVi}) ${oppDesc}${kyColSuffix}`;
      } else {
        dhKyClashText = `${dhKy.starName} Hóa Kỵ đóng tại ${dhKy.palaceName} (${dhKy.branchVi})${kyColSuffix}`;
      }
    }
    const leadDh = `Mạch Thể–Dụng Đại Vận${dhStem ? ` can ${dhStem}` : ''}`;
    const sentA = [dhLocText, dhKyClashText].filter(Boolean).join(', đồng thời ');
    if (sentA) out.push(ensureSentence(`${leadDh} ${sentA}`));
  }

  // Sentence (B): Lưu Niên stem Hóa Lộc / Hóa Kỵ landing + opposite-palace xung
  if (lnLoc || lnKy) {
    let lnLocText = '';
    if (lnLoc) {
      const lnLocTags: string[] = [];
      if (bmKy && lnLoc.branchIndex === bmKy.branchIndex) {
        lnLocTags.push(`tạo thế Lộc–Kỵ giao chiến cùng ${bmKy.starName} Hóa Kỵ Sinh Niên`);
      } else if (dhKy && lnLoc.branchIndex === dhKy.branchIndex) {
        lnLocTags.push(`tạo thế Lộc–Kỵ giao chiến cùng ${dhKy.starName} Hóa Kỵ Đại Vận`);
      } else if (bmLoc && lnLoc.branchIndex === bmLoc.branchIndex) {
        lnLocTags.push('tạo thế điệp Lộc cùng Sinh Niên');
      } else if (dhLoc && lnLoc.branchIndex === dhLoc.branchIndex) {
        lnLocTags.push('tạo thế điệp Lộc cùng Đại Vận');
      }
      const tagSuffix = lnLocTags.length > 0 ? ` — ${lnLocTags[0]}` : '';
      lnLocText = `${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName} (${lnLoc.branchVi})${tagSuffix}`;
    }

    let lnKyText = '';
    if (lnKy) {
      const lnKyOpp = findPalaceByBranch(allPalaces, getXungChieuIndex(lnKy.branchIndex));
      const lnKyTags: string[] = [];
      if (bmLoc && lnKy.branchIndex === bmLoc.branchIndex) {
        lnKyTags.push('tạo thế Lộc–Kỵ giao chiến cùng Sinh Niên');
      } else if (dhLoc && lnKy.branchIndex === dhLoc.branchIndex) {
        lnKyTags.push('tạo thế Lộc–Kỵ giao chiến cùng Đại Vận');
      } else if (bmKy && lnKy.branchIndex === bmKy.branchIndex) {
        lnKyTags.push('tạo thế Song Kỵ cùng Sinh Niên');
      } else if (dhKy && lnKy.branchIndex === dhKy.branchIndex) {
        lnKyTags.push('tạo thế Song Kỵ cùng Đại Vận');
      }
      const kyTagSuffix = lnKyTags.length > 0 ? ` — ${lnKyTags[0]}` : '';
      const oppClause = lnKyOpp
        ? ` xung trực diện đối cung ${lnKyOpp.palaceName} (${lnKyOpp.branchVi})${isLncBranch(lnKyOpp.branchIndex) ? ', vốn là Lai Nhân Cung' : ''}`
        : '';
      lnKyText = `${lnKy.starName} Hóa Kỵ đóng tại ${lnKy.palaceName} (${lnKy.branchVi})${oppClause}${kyTagSuffix}`;
    }

    const sentB = `Trên tầng Lưu Niên ${targetYear ?? ''}${lnStem ? ` (can ${lnStem})` : ''}, ${[lnLocText, lnKyText].filter(Boolean).join(', trong khi ')}`;
    out.push(ensureSentence(sentB));
  }

  // Sentence (C): 4-layer Liên Hoàn highlight (3-layer Điệp Lộc/Điệp Kỵ, or Phản Cung/Hồi Đầu/Chuyển Kỵ on active Đại Vận / Lưu Niên focus)
  const lienHoan = analyzeBacPhaiLienHoan(allPalaces, bacPhaiContext, timing);
  const existingText = out.join(' ');
  const activeBranches = new Set<number>();
  if (dhPalace) activeBranches.add(dhPalace.branchIndex);
  if (lnLoc) activeBranches.add(lnLoc.branchIndex);
  if (lnKy) activeBranches.add(lnKy.branchIndex);
  if (dhKy) activeBranches.add(dhKy.branchIndex);

  const lienHoanBits: string[] = [];
  const multiDiep =
    lienHoan.diepKyHits.find((h) => h.layers.length >= 3 || (h.kind === 'axis_xung' && !existingText.includes(h.palaceName))) ??
    lienHoan.diepLocHits.find((h) => h.layers.length >= 3 || (h.kind === 'axis_xung' && !existingText.includes(h.palaceName)));
  if (multiDiep && !existingText.toLowerCase().includes(multiDiep.kind === 'same_palace' ? 'điệp' : 'đồng trục')) {
    lienHoanBits.push(multiDiep.summaryVi);
  }
  const activeLoop = lienHoan.kyLoopHits.find(
    (h) => activeBranches.has(h.fromBranchIndex) || activeBranches.has(h.targetBranchIndex),
  );
  if (activeLoop) {
    lienHoanBits.push(
      `Trên trục năm ${targetYear ?? ''}, vòng ${activeLoop.kind === 'phan_cung_ky' ? 'Phản Cung Kỵ' : 'Hồi Đầu Kỵ'} giữa ${activeLoop.fromPalaceName} và ${activeLoop.targetPalaceName} đòi hỏi siết kỷ luật cam kết`,
    );
  } else if (dhPalace && lienHoan.chuyenKyByBranch[dhPalace.branchIndex]) {
    const ck = lienHoan.chuyenKyByBranch[dhPalace.branchIndex]!;
    lienHoanBits.push(
      `Dòng Chuyển Kỵ từ Đại Vận ${ck.fromPalaceName} qua ${ck.viaPalaceName} kéo điểm áp lực cuối về ${ck.toPalaceName} (${ck.toBranchVi}) trong năm ${targetYear ?? ''}`,
    );
  }
  if (lienHoanBits.length > 0) {
    out.push(ensureSentence(sanitizeConsumerProse(lienHoanBits.slice(0, 2).join('; đồng thời '))));
  }

  return out;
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
  readonly silo?: ReadingSiloId | undefined;
  readonly chapterLedger?: ClauseLedger | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
}): ChapterSubSectionV2 {
    const {
    id,
    palaces,
    allPalaces,
    spine,
    annual,
    timing,
    palaceAgeByBranch,
    targetYear,
    silo = 'nam-phai',
    chapterLedger,
    bacPhaiContext,
  } = params;
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const year = timing?.targetYear ?? annual?.targetYear ?? targetYear;
  const focus = palaces[0];
  const sentences: string[] = [];

  const dhBranch = resolveAuthoritativeTimingBranch(timing, 'daiHanPalaceBranch', annual?.activeDaiHanPalaceBranch);
  const lnBranch = resolveAuthoritativeTimingBranch(timing, 'luuNienPalaceBranch', annual?.luuNienPalaceBranch);
  const thBranch = isBacPhai
    ? null
    : resolveAuthoritativeTimingBranch(timing, 'tieuHanPalaceBranch', annual?.tieuHanPalaceBranch);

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
        ? `có ${dhPalace.majorStars.map((s) => formatStarLabelLocalized(s, silo)).join(' – ')} tọa thủ`
        : dhPalace.borrowedMajorStars.length > 0
          ? isBacPhai
            ? `Vô Chính Diệu, đối cung xung chiếu ${dhPalace.borrowedMajorStars.map((s) => s.name).join(' – ')}`
            : `Vô Chính Diệu, mượn chiếu ${dhPalace.borrowedMajorStars.map((s) => s.name).join(' – ')}`
          : 'Vô Chính Diệu';
      const dhResidentSat = isBacPhai ? [] : extractResidentPhuTinh(dhPalace, 'sat', silo);
      const dhSatTag = dhResidentSat.length > 0
        ? `, đồng cung sát/bại tinh ${joinListVi(dhResidentSat.slice(0, 3))}`
        : '';
      const lnResidentSat = !isBacPhai && lnPalace ? extractResidentPhuTinh(lnPalace, 'sat', silo) : [];
      const lnInline = !isBacPhai && lnPalace
        ? `; bước vào ${yearTag}, Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})${lnResidentSat.length > 0 ? ` gặp ${joinListVi(lnResidentSat.slice(0, 2))}` : ''}${thPalace ? (thPalace.branchIndex === lnPalace.branchIndex ? `, trùng Tiểu Hạn tại ${thPalace.branchVi}` : `, Tiểu Hạn qua cung ${thPalace.palaceName} (${thPalace.branchVi})`) : ''}`
        : '';
      sentences.push(
        ensureSentence(
          isBacPhai
            ? `Đại Vận 10 năm${ageSpan} tại cung ${dhPalace.palaceName} (${dhCanChi || dhPalace.branchVi}, ${dhStars})${lnPalace ? `; sang ${yearTag}, Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})` : ''}`
            : silo === 'toan-thu'
              ? `Đại Hạn 10 năm${ageSpan} đóng tại cung ${dhPalace.palaceName} (${dhCanChi || dhPalace.branchVi}), ${dhStars}${dhSatTag}${lnInline}`
              : `Đại Vận 10 năm${ageSpan} đóng tại cung ${dhPalace.palaceName} (${dhCanChi || dhPalace.branchVi}), ${dhStars}${dhSatTag}${lnInline}`,
        ),
      );
    } else if (timing?.daiHanPalaceName && timing?.daiHanBranchVi) {
      sentences.push(
        ensureSentence(
          `${isBacPhai ? 'Đại Vận' : 'Đại Hạn'} 10 năm${ageSpan} đi qua cung ${timing.daiHanPalaceName} (${dhCanChi || timing.daiHanBranchVi})`,
        ),
      );
    }

    if (isBacPhai && lnPalace && !dhPalace) {
      sentences.push(
        ensureSentence(
          `Bước vào ${yearTag}, Lưu Niên chuyển sang cung ${lnPalace.palaceName} (${lnPalace.branchVi}), mở trục Dụng đối ứng cùng Đại Vận`,
        ),
      );
    }

    // Nam Phái: surface 2026 Lưu Động Tinh + direct natal collisions as its own crisp sentence!
    if (silo === 'nam-phai') {
      const luuDongLine = buildLuuDongTinhAndCollisionsSentence({
        allPalaces,
        lnPalace,
        yearCanChiVi: yearCanChi,
        targetYear: year,
      });
      if (luuDongLine) {
        sentences.push(luuDongLine);
      }
    }

    // Strictly separate Đại Hạn Tứ Hóa vs Lưu Niên Tứ Hóa — ALWAYS render both layers (including when stems coincide!),
    // explicitly naming Tam Hóa trùng phùng / Song Hóa điệp hội & enforcing {0,6} (BP) vs {0,4,6,8} (NP/TT) Khoa giải Kỵ!
    const validCollisions = isBacPhai
      ? spine.sihuaCollisions.filter((c) => !/Lộc Tồn|Địa Không|Địa Kiếp/i.test(c.summaryVi))
      : spine.sihuaCollisions;
    const dongCanCol = validCollisions.find((c) => c.kind === 'dong_can');
    const sameDhAndLnStem = Boolean(
      timing?.daiHanStemVi &&
        spine.luuNienStemVi &&
        timing.daiHanStemVi === spine.luuNienStemVi &&
        spine.daiHanSihua.length > 0 &&
        spine.luuNienSihua.length > 0,
    );
    const bmLocChk = spine.banMenhSihua.find((t) => t.transformVi === 'Hóa Lộc');
    const bmKyChk = spine.banMenhSihua.find((t) => t.transformVi === 'Hóa Kỵ');
    const dhLocChk = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
    const dhKyChk = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
    const lnLocChk = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc');
    const lnKyChk = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
    const sameNatalAndDhStem = Boolean(
      (timing?.daiHanStemVi &&
        spine.natalYearStemVi &&
        timing.daiHanStemVi === spine.natalYearStemVi) ||
        (bmLocChk &&
          dhLocChk &&
          bmKyChk &&
          dhKyChk &&
          bmLocChk.starName === dhLocChk.starName &&
          bmKyChk.starName === dhKyChk.starName),
    );
    const sameNatalAndLnStem = Boolean(
      (spine.luuNienStemVi &&
        spine.natalYearStemVi &&
        spine.luuNienStemVi === spine.natalYearStemVi) ||
        (bmLocChk &&
          lnLocChk &&
          bmKyChk &&
          lnKyChk &&
          bmLocChk.starName === lnLocChk.starName &&
          bmKyChk.starName === lnKyChk.starName),
    );
    const formatSihuaEntries = (
      list: readonly ReadingSihuaTransformInput[],
      order: readonly string[],
    ): string =>
      order
        .map((tr) => list.find((t) => t.transformVi === tr))
        .filter((x): x is ReadingSihuaTransformInput => Boolean(x))
        .map((t) =>
          `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` tại ${t.palaceName}` : t.branchVi ? ` (${t.branchVi})` : ''}`.trim(),
        )
        .join(', ');

    if (isBacPhai && sameDhAndLnStem && dongCanCol) {
      const bmKy = spine.banMenhSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const dhKhoa = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Khoa');
      const lnKy = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const knownThreeKyBranches = new Set(
        [bmKy?.branchIndex, dhKy?.branchIndex, lnKy?.branchIndex].filter(
          (b): b is number => b !== undefined,
        ),
      );
      const hasThreeRecordedKy = Boolean(
        bmKy &&
          dhKy &&
          lnKy &&
          bmKy.starName === dhKy.starName &&
          dhKy.starName === lnKy.starName &&
          knownThreeKyBranches.size <= 1,
      );
      const kyResonanceNote = hasThreeRecordedKy && dhKy
        ? ` và hình thành thế Tam Trùng Kỵ trên ${formatSihuaHostLabel(dhKy.starName, 'Hóa Kỵ')}`
        : '';
      // STRICT {0, 6} axis check for Bắc Phái Phi Tinh (NEVER Tam Hợp!)
      const BP_AXIS_OFFSETS = new Set([0, 6]);
      const isKhoaOnKyAxis = Boolean(
        dhKhoa &&
          dhKhoa.branchIndex !== undefined &&
          [bmKy, dhKy, lnKy].some(
            (k) =>
              k?.branchIndex !== undefined &&
              BP_AXIS_OFFSETS.has((((dhKhoa.branchIndex! - k.branchIndex) % 12) + 12) % 12),
          ),
      );
      const khoaTail = dhKhoa
        ? isKhoaOnKyAxis
          ? `, trong khi ${formatSihuaHostLabel(dhKhoa.starName, 'Hóa Khoa')} tại ${dhKhoa.palaceName ?? dhKhoa.branchVi ?? 'cung đối ứng'} đối ứng mở lối Khoa giải bằng phương pháp minh bạch`
          : `, còn ${formatSihuaHostLabel(dhKhoa.starName, 'Hóa Khoa')} tại ${dhKhoa.palaceName ?? dhKhoa.branchVi ?? 'bản cung'} trợ thêm uy tín chuyên môn ở cung riêng`
        : '';
      sentences.push(
        ensureSentence(
          `Đáng chú ý, can Đại Vận (${dhCanChi}) trùng khớp với cả can Bản Mệnh lẫn Lưu Niên ${year ?? ''} (${yearCanChi ?? spine.luuNienStemVi}), gây Tam Hóa trùng phùng ba tầng${kyResonanceNote}${khoaTail}`,
        ),
      );
      sentences.push(
        ...buildBacPhaiAnnualTheDungTraceVi({
          allPalaces,
          palaceAgeByBranch,
          timing,
          spine,
          bacPhaiContext,
          targetYear: year,
          dhPalace,
        }),
      );
    } else if (isBacPhai) {
      const traceSents = buildBacPhaiAnnualTheDungTraceVi({
        allPalaces,
        palaceAgeByBranch,
        timing,
        spine,
        bacPhaiContext,
        targetYear: year,
        dhPalace,
      });
      if (traceSents.length > 0) {
        sentences.push(...traceSents.slice(0, 1).map((t) => trimClauseToWordBudget(t, 38)));
      }
      // Keep Bắc Phái Ch 6 timing concise (<= 105w total) so downstream paragraph flattening never creates a >115w block;
      // multi-layer collisions (Song Lộc / Khoa giải Kỵ) are already surfaced in Ch 6 Interactions.
    } else if (sameDhAndLnStem) {
      // Nam Phái & Toàn Thư: ĐH stem === LN stem (either 3-layer Tam Hóa trùng phùng OR 2-layer Song Hóa điệp hội)
      // ALWAYS explicitly surface BOTH `Tứ Hóa Đại Hạn` AND `Tứ Hóa Lưu Niên ${year}` + stacked amplification!
      const bmKy = spine.banMenhSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const dhKhoa = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Khoa');
      const lnKy = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const knownThreeKyBranches = new Set(
        [bmKy?.branchIndex, dhKy?.branchIndex, lnKy?.branchIndex].filter(
          (b): b is number => b !== undefined,
        ),
      );
      const hasThreeRecordedKy = Boolean(
        sameNatalAndDhStem &&
          bmKy &&
          dhKy &&
          lnKy &&
          bmKy.starName === dhKy.starName &&
          dhKy.starName === lnKy.starName &&
          knownThreeKyBranches.size <= 1,
      );
      const AXIS_OFFSETS = new Set([0, 4, 6, 8]);
      const isKhoaOnKyAxis = Boolean(
        dhKhoa &&
          dhKhoa.branchIndex !== undefined &&
          [bmKy, dhKy, lnKy].some(
            (k) =>
              k?.branchIndex !== undefined &&
              AXIS_OFFSETS.has((((dhKhoa.branchIndex! - k.branchIndex) % 12) + 12) % 12),
          ),
      );
      const khoaTail = dhKhoa
        ? isKhoaOnKyAxis
          ? `; ${formatSihuaHostLabel(dhKhoa.starName, 'Hóa Khoa')} tại ${dhKhoa.palaceName ?? dhKhoa.branchVi ?? 'cung chiếu'} chiếu đúng trục mở lối Khoa giải Kỵ`
          : `; còn ${formatSihuaHostLabel(dhKhoa.starName, 'Hóa Khoa')} tại ${dhKhoa.palaceName ?? dhKhoa.branchVi ?? 'bản cung'} trợ riêng uy tín chuyên môn`
        : '';
      const allFourDh = formatSihuaEntries(spine.daiHanSihua, ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);
      const lnLabel = `Tứ Hóa Lưu Niên ${year ?? ''}${yearCanChi ? ` (${yearCanChi})` : ''}`.trim();
      const dhLabel = `Tứ Hóa Đại Hạn (can ${timing?.daiHanStemVi} — ${dhCanChi})`;
      if (sameNatalAndDhStem) {
        const kyNote = hasThreeRecordedKy && dhKy
          ? `, kết thành thế Tam Trùng Kỵ trên ${formatSihuaHostLabel(dhKy.starName, 'Hóa Kỵ')}`
          : '';
        sentences.push(
          ensureSentence(
            `${dhLabel} đồng can ${timing?.daiHanStemVi} với Bản Mệnh và ${lnLabel}, tạo thế Tam Hóa trùng phùng (Điệp Hóa ba tầng) chồng lực lên đúng 4 điểm gốc: ${allFourDh}${kyNote}${khoaTail}`,
          ),
        );
      } else {
        sentences.push(
          ensureSentence(
            `${dhLabel} trùng can ${timing?.daiHanStemVi} cùng ${lnLabel}, tạo thế Song Hóa điệp hội khuếch đại đồng loạt ${allFourDh}${khoaTail}`,
          ),
        );
      }
      const unseenCollisions = validCollisions.filter(
        (c) =>
          c.kind !== 'dong_can' &&
          !chapterLedger?.emittedRuleIds.has(`collision:${c.kind}`) &&
          !chapterLedger?.emittedFingerprints.has(fingerprintText(c.summaryVi)),
      );
      if (unseenCollisions[0]) {
        chapterLedger?.emittedRuleIds.add(`collision:${unseenCollisions[0].kind}`);
        chapterLedger?.emittedFingerprints.add(fingerprintText(unseenCollisions[0].summaryVi));
        sentences.push(trimClauseToWordBudget(unseenCollisions[0].summaryVi, 36));
      }
    } else {
      const dhTerm = 'Đại Hạn';
      if (spine.daiHanSihua.length > 0) {
        const dhFormatted = formatSihuaEntries(spine.daiHanSihua, ['Hóa Lộc', 'Hóa Quyền', 'Hóa Kỵ']);
        if (dhFormatted) {
          const stemPrefix = timing?.daiHanStemVi
            ? `Tứ Hóa ${dhTerm} (can ${timing.daiHanStemVi} — ${dhCanChi})`
            : `Tứ Hóa ${dhTerm}`;
          const diepTag = sameNatalAndDhStem ? ' (Song Hóa điệp hội cùng Bản Mệnh)' : '';
          sentences.push(ensureSentence(`${stemPrefix}${diepTag} nhấn vào ${dhFormatted}`));
        }
      }
      if (spine.luuNienSihua.length > 0) {
        const lnFormatted = formatSihuaEntries(spine.luuNienSihua, ['Hóa Lộc', 'Hóa Khoa', 'Hóa Kỵ']);
        if (lnFormatted) {
          const lnLabel = `Tứ Hóa Lưu Niên ${year ?? ''}${yearCanChi ? ` (${yearCanChi})` : ''}`.trim();
          const lnDiepTag = sameNatalAndLnStem ? ' (Song Hóa điệp hội cùng Bản Mệnh)' : '';
          sentences.push(ensureSentence(`${lnLabel}${lnDiepTag} kích hoạt ${lnFormatted}`));
        }
      }
      // Anti-Clone: skip any collision already emitted in Interactions (`chapterLedger`)!
      const unseenCollisions = validCollisions.filter(
        (c) =>
          !chapterLedger?.emittedRuleIds.has(`collision:${c.kind}`) &&
          !chapterLedger?.emittedFingerprints.has(fingerprintText(c.summaryVi)),
      );
      const otherCol = unseenCollisions.find((c) => c.kind !== 'dong_can') ?? unseenCollisions[0];
      if (otherCol) {
        chapterLedger?.emittedRuleIds.add(`collision:${otherCol.kind}`);
        chapterLedger?.emittedFingerprints.add(fingerprintText(otherCol.summaryVi));
        sentences.push(trimClauseToWordBudget(otherCol.summaryVi, 36));
      }
    }

    // Concrete 2026 seasonal / Lưu Nguyệt branch windows as its own clean sentence
    if (!sentences.some((s) => /Lưu Nguyệt/i.test(s))) {
      const seasonalWindowLine = buildSeasonalLuuNguyetSentence({
        allPalaces,
        dhPalace,
        lnPalace,
        spine,
        targetYear: year,
        silo,
      });
      if (seasonalWindowLine) sentences.push(seasonalWindowLine);
    }

    if (sentences.length === 0) {
      sentences.push(
        isBacPhai
          ? `Khi đọc vận trình ${yearTag} theo Bắc Phái Phi Tinh, nguyên tắc cốt lõi là lấy Đại Vận 10 năm làm thể nền rồi đối chiếu tầng Phi Tứ Hóa của Lưu Niên.`
          : `Khi đọc vận trình ${yearTag}, nguyên tắc cốt lõi là lấy khung Đại Hạn 10 năm làm nền dài hạn rồi mới soi chiếu mức kích hoạt thực tế của Lưu Niên và Tiểu Hạn.`,
      );
    }

    return {
      id: `${id}-timing`,
      kind: 'timing',
      headingVi: isBacPhai
        ? (year ? `Phi Hóa Đại Vận & Lưu Niên năm ${year}` : 'Phi Hóa Đại Vận & Lưu Niên')
        : (year ? `Nhịp Đại Hạn 10 năm & Lưu Niên năm ${year}` : 'Nhịp Đại Hạn 10 năm & Lưu Niên'),
      bodyVi: trimTimingPreservingAnchors(sentences, isBacPhai ? 88 : 145),
    };
  }

  // CHAPTERS 1–4 (`ban-than`, `nghe`, `tai-dien`, `tinh-cam`):
  // Dedicated Bắc Phái Phi Tinh Ch 1–4 Timing (100% live Phi Hóa vectors — ZERO cloning of Toàn Thư!)
  if (isBacPhai && focus) {
    const bpBody = buildBacPhaiChapterTimingBody({
      id,
      palaces,
      allPalaces,
      spine,
      timing,
      palaceAgeByBranch,
      bacPhaiContext,
      dhPalace,
      lnPalace,
      ageSpan,
      year,
    });
    const bpTimingHeading: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': year ? `Phi Hóa Đại Vận & Lưu Niên ${year} trên trục Mệnh – Thân` : 'Phi Hóa Đại Vận & Lưu Niên trên trục Mệnh – Thân',
      nghe: year ? `Phi Hóa Đại Vận & Lưu Niên ${year} tại cung Quan Lộc` : 'Phi Hóa Đại Vận & Lưu Niên tại cung Quan Lộc',
      'tai-dien': year ? `Phi Hóa Đại Vận & Lưu Niên ${year} trên trục Tài – Điền` : 'Phi Hóa Đại Vận & Lưu Niên trên trục Tài – Điền',
      'tinh-cam': year ? `Phi Hóa Đại Vận & Lưu Niên ${year} tại cung Phu Thê` : 'Phi Hóa Đại Vận & Lưu Niên tại cung Phu Thê',
      'theo-nam': year ? `Phi Hóa Đại Vận & Lưu Niên năm ${year}` : 'Phi Hóa Đại Vận & Lưu Niên',
    };
    if (bpBody) {
      return {
        id: `${id}-timing`,
        kind: 'timing',
        headingVi: bpTimingHeading[id],
        bodyVi: bpBody,
      };
    }
  }

  const dhStageLabel = silo === 'toan-thu' ? 'Đại Hạn' : 'Đại Vận';
  if (dhPalace && focus) {
    const dhHeader = `${dhStageLabel}${ageSpan} tại ${dhPalace.palaceName} (${dhPalace.branchVi}${timing?.daiHanStemVi ? `, can ${timing.daiHanStemVi}` : ''})`;
    sentences.push(
      describeDaiHanImpactOnDomain(id, dhPalace, focus, spine.lifeStage, dhHeader, silo),
    );
  } else if (timing?.daiHanPalaceName) {
    sentences.push(
      ensureSentence(`Trong khung ${dhStageLabel}${ageSpan} tại ${timing.daiHanPalaceName}, trục ${focus?.palaceName ?? 'này'} vận hành theo nhịp điều tiết dài hạn`),
    );
  }

  if (lnPalace || thPalace) {
    const annualLine = describeAnnualPalaceShift(id, lnPalace, thPalace, focus, yearTag, silo, year);
    if (annualLine) sentences.push(annualLine);
  }

  // Axis-specific Tứ Hóa hits (strictly labeled by layer: Đại Hạn vs Lưu Niên!)
  const dhHits = findAxisSihuaHits(spine.daiHanSihua, focus?.branchIndex);
  const lnHits = findAxisSihuaHits(spine.luuNienSihua, focus?.branchIndex);
  const hitBits: string[] = [];
  if (dhHits.length > 0) {
    const dhTerm = isBacPhai ? 'Đại Vận' : 'Đại Hạn';
    const dhPrefix = isBacPhai
      ? timing?.daiHanStemVi
        ? `Phi Hóa ${dhTerm} (can ${timing.daiHanStemVi})`
        : `Phi Hóa ${dhTerm}`
      : timing?.daiHanStemVi
        ? `Tứ Hóa ${dhTerm} (can ${timing.daiHanStemVi})`
        : `Tứ Hóa ${dhTerm}`;
    hitBits.push(
      `${dhPrefix} ${isBacPhai ? 'dẫn khí lên trục' : 'chạm trục'} gồm ${dhHits.slice(0, 2).map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` tại ${t.palaceName}` : ''}`).join(', ')}`,
    );
  }
  if (lnHits.length > 0) {
    hitBits.push(
      isBacPhai
        ? `Phi Hóa Lưu Niên ${year ?? ''} dẫn khí lên trục qua ${lnHits.slice(0, 2).map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` tại ${t.palaceName}` : ''}`).join(', ')}`
        : `Tứ Hóa Lưu Niên ${year ?? ''} tác động lên trục qua ${lnHits.slice(0, 2).map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` tại ${t.palaceName}` : ''}`).join(', ')}`,
    );
  }
  if (hitBits.length > 0 && sentences.length < 2) {
    sentences.push(ensureSentence(hitBits.join('; trong khi ')));
  } else if (sentences.length < 2 && (id === 'ban-than' || id === 'nghe')) {
    const baziDvLine = formatBaziDaiVanSummary(spine.activeBaziDaiVan, spine.activeBaziDaiVanVi, id, silo);
    if (baziDvLine) sentences.push(baziDvLine);
  }

  if (sentences.length === 0) {
    sentences.push(
      `Đặt trục ${focus ? focus.palaceName : 'đang xét'} trong bối cảnh ${yearTag}, nhịp hành động hiệu quả nhất là bám sát khung ${isBacPhai ? 'Đại Vận' : 'Đại Hạn'} 10 năm rồi điều chỉnh linh hoạt theo độ kích hoạt của Lưu Niên.`,
    );
  }

  const chapterTimingHeading: Readonly<Record<CoreChapterDomain, string>> = isBacPhai
    ? {
        'ban-than': year ? `Phi Hóa Đại Vận & Lưu Niên ${year} trên trục Mệnh – Thân` : 'Phi Hóa Đại Vận & Lưu Niên trên trục Mệnh – Thân',
        nghe: year ? `Phi Hóa Đại Vận & Lưu Niên ${year} tại cung Quan Lộc` : 'Phi Hóa Đại Vận & Lưu Niên tại cung Quan Lộc',
        'tai-dien': year ? `Phi Hóa Đại Vận & Lưu Niên ${year} trên trục Tài – Điền` : 'Phi Hóa Đại Vận & Lưu Niên trên trục Tài – Điền',
        'tinh-cam': year ? `Phi Hóa Đại Vận & Lưu Niên ${year} tại cung Phu Thê` : 'Phi Hóa Đại Vận & Lưu Niên tại cung Phu Thê',
        'theo-nam': year ? `Phi Hóa Đại Vận & Lưu Niên năm ${year}` : 'Phi Hóa Đại Vận & Lưu Niên',
      }
    : {
        'ban-than': year ? `Điểm chạm Đại Hạn & Lưu Niên ${year} lên trục Mệnh – Thân` : 'Điểm chạm Đại Hạn & Lưu Niên lên trục Mệnh – Thân',
        nghe: year ? `Điểm chạm Đại Hạn & Lưu Niên ${year} lên cung Quan Lộc` : 'Điểm chạm Đại Hạn & Lưu Niên lên cung Quan Lộc',
        'tai-dien': year ? `Điểm chạm Đại Hạn & Lưu Niên ${year} lên trục Tài – Điền` : 'Điểm chạm Đại Hạn & Lưu Niên lên trục Tài – Điền',
        'tinh-cam': year ? `Điểm chạm Đại Hạn & Lưu Niên ${year} lên cung Phu Thê` : 'Điểm chạm Đại Hạn & Lưu Niên lên cung Phu Thê',
        'theo-nam': year ? `Nhịp Đại Hạn 10 năm & Lưu Niên năm ${year}` : 'Nhịp Đại Hạn 10 năm & Lưu Niên',
      };

  return {
    id: `${id}-timing`,
    kind: 'timing',
    headingVi: chapterTimingHeading[id],
    bodyVi: trimSentenceListToWordBudget(
      sentences,
      isBacPhai ? (id === 'tinh-cam' ? 68 : 42) : id === 'ban-than' ? 76 : 82,
    ),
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
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const primary = palaces[0];
  const anchor = primary ? `cung ${palaceLabelShort(primary)}` : 'mục này';
  const starLead =
    primary && !primary.voChinhDieu && primary.majorStars.length > 0
      ? primary.majorStars.map((s) => s.name).join(' – ')
      : '';
  const anchorWithStar = primary && starLead
    ? `cung ${primary.palaceName} (${primary.branchVi}) có ${starLead}`
    : anchor;
  const markNote = !isBacPhai && primary && (primary.tuanTrung || primary.trietLo)
    ? lifeStage === 'mature'
      ? ` Với dấu ấn ${palaceMarkLabel(primary)}, độ chín tuổi hậu vận cho phép giữ nhịp khoan thai và chọn lọc kỹ hơn thay vì mở rộng ồ ạt.`
      : lifeStage === 'youth'
        ? ` Vì ${palaceMarkLabel(primary)} án ngữ tại ${anchor}, đi theo từng chặng ngắn có kiểm chứng giúp rèn nền chắc tay thay vì nôn nóng.`
        : ` Trước nhịp tiết chế của ${palaceMarkLabel(primary)} tại ${anchor}, tách mục tiêu theo từng cột mốc cụ thể giúp giảm va vấp không đáng có.`
    : '';
  if (silo !== 'nam-phai') {
    const siloName = silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
    return hasBaziBlock
      ? `Trong khung đối chiếu của ${siloName}, lấy cấu trúc sao tại ${anchor} đặt song song với Bát Tự độc lập làm hai điểm neo tách bạch.${markNote}`
      : isBacPhai
        ? `Trong khung đối chiếu của Bắc Phái Phi Tinh, bám sát 18 chính–phụ tinh, Lai Nhân Cung cùng các mũi Phi Tứ Hóa tại ${anchor} mà không trộn quy tắc khác hệ phái.`
        : `Trong khung đối chiếu của Toàn Thư, bám sát chính tinh, độ sáng và hội chiếu tam phương tại ${anchor} mà không trộn quy tắc khác hệ phái.${markNote}`;
  }
  if (!hasTuViRules) {
    if (id === 'tinh-cam') {
      if (lifeStage === 'youth') {
        return hasBaziBlock
          ? `Trên trục ${anchorWithStar}, soi phối hợp sắc thái sao cùng tín hiệu chi ngày bên Bát Tự để hiểu rõ chuẩn mực chọn người đồng hành phù hợp thay vì vội chạy theo cảm xúc nhất thời.${markNote}`
          : `Đọc kỹ bộ sao tại ${anchorWithStar} giúp định hình sớm ranh giới ứng xử và tiêu chuẩn tìm người đồng hành bền vững.${markNote}`;
      }
      if (lifeStage === 'mature') {
        return hasBaziBlock
          ? `Với thế sao tại ${anchorWithStar} đặt cạnh nhịp chi ngày bên Bát Tự, trọng tâm hậu vận nằm ở sự thấu hiểu êm đềm và san sẻ nhẹ nhàng trong nếp sống gia đạo.${markNote}`
          : `Đặt trục ${anchorWithStar} vào độ chín hậu vận, sự khoan dung và lắng nghe đều đặn tạo nên nền hòa khí vững chắc nhất.${markNote}`;
      }
      return hasBaziBlock
        ? `Đặt sắc thái ${anchorWithStar} cạnh tín hiệu chi ngày Tứ Trụ để giữ đối thoại thẳng thắn, tháo gỡ khác biệt sinh hoạt ngay khi còn nhỏ.${markNote}`
        : `Từ thế sao ${anchorWithStar}, xây quy ước trao đổi minh bạch giữa hai phía giúp mạch gắn kết bền hơn trước áp lực công việc.${markNote}`;
    }
    return hasBaziBlock
      ? `Trên trục ${anchorWithStar}, đối chiếu song song cấu trúc sao với góc nhìn Bát Tự giúp chọn nhịp tiến – giữ sát thực tế từng chặng.${markNote}`
      : `Trên trục ${anchorWithStar}, cân chỉnh hành động theo độ sáng chính tinh và cán cân phụ tinh tam phương giúp đặt lực đúng chỗ.${markNote}`;
  }
  switch (id) {
    case 'ban-than':
      return lifeStage === 'mature'
        ? `Lấy độ chín kinh nghiệm từ ${anchor} làm nền giữ sức bền tinh thần, tinh giản các cam kết tiêu hao và chuyển dần sang vai trò định hướng.${markNote}`
        : `Dựa vào bản chất thực tại ${anchor} để chọn đúng môi trường phát huy sở trường, đồng thời nhận diện sớm điểm dễ quá tải cảm xúc.${markNote}`;
    case 'nghe':
      return lifeStage === 'mature'
        ? `Ưu tiên vai trò cố vấn, giám sát hoặc bảo toàn uy tín chuyên môn gắn với ${anchor} thay vì tự ôm đồm nhịp tác nghiệp cường độ cao.${markNote}`
        : `Chọn vai trò có tiêu chí đo lường rõ ràng, khớp đúng khí chất sao tại ${anchor} để tích lũy năng lực thực chiến và vị thế dài hơi.${markNote}`;
    case 'tai-dien':
      return lifeStage === 'mature'
        ? `Đặt trọng tâm vào bảo toàn vốn gốc, tính thanh khoản và sự minh bạch sở hữu điền sản gắn với ${anchor}.${markNote}`
        : `Tách rạch ròi nguồn tiền xoay vòng với lớp tích lũy dài hạn, kiểm chứng kỹ dòng tiền thực trước mọi cam kết tài sản lớn gắn với ${anchor}.${markNote}`;
    case 'tinh-cam':
      return lifeStage === 'youth'
        ? `Rèn sự thẳng thắn về kỳ vọng và tôn trọng ranh giới cá nhân để mạch tình cảm tại ${anchor} lớn lên trên nền tin cậy thực tế.${markNote}`
        : lifeStage === 'mature'
          ? `Chú trọng sự đồng điệu trong nếp sống hằng ngày, chia sẻ trách nhiệm gia đạo nhẹ nhàng và lắng nghe nhau ở chiều sâu của ${anchor}.${markNote}`
          : `Giữ đối thoại thẳng thắn về chuẩn mực sống chung và cách xử lý khác biệt để mạch gắn kết tại ${anchor} không bị dồn nén âm thầm.${markNote}`;
    case 'theo-nam':
      return `Trong năm ${targetYear ?? 'đang xét'}, phân bổ sức lực bám sát cung nhập hạn ${anchor}, xử lý dứt điểm đầu việc trọng yếu trước khi mở bước ngoặt mới.${markNote}`;
    default:
      return `Dùng cấu trúc sao tại ${anchor} làm điểm đối chiếu khách quan theo từng chặng tuổi.${markNote}`;
  }
}

function palaceMarkLabel(palace: TopicPalaceInput): string {
  return [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean).join(' và ');
}

/**
 * Mechanism-specific, star-grounded, life-stage-calibrated Bullet 1
 * (Keyed to actual primary star + cluster + lifeStage — ZERO cloned Barnum templates, ZERO "bạn đời" on youth!).
 */
function buildStarMechanismBullet(
  id: CoreChapterDomain,
  palace: TopicPalaceInput,
  lifeStage: LifeStageId,
  spine?: ChartNarrativeSpineV2,
  targetYear?: number,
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
          : lifeStage === 'youth'
            ? `Với thế Vô Chính Diệu tại ${place}${oppTag}, ưu tiên quan sát sự tương thích về nếp sống và cách giải quyết mâu thuẫn hơn là rung động nhất thời.`
            : `Với thế Vô Chính Diệu tại ${place}${oppTag}, chú trọng sự tương thích về nhịp sống và cách giải quyết vấn đề thực tế hơn là cảm xúc bộc phát ban đầu.`;
      case 'theo-nam':
        return `Do cung nhập hạn ${place} Vô Chính Diệu${oppTag}, lấy lực chiếu đối cung làm kim chỉ nam và dựng sẵn phương án dự phòng trước biến động từ môi trường ngoài.`;
    }
  }

  const starNames = palace.majorStars.map((s) => s.name).join(' – ');
  const firstStar = palace.majorStars[0]?.name ?? '';

  if (id === 'ban-than') {
    if (lifeStage === 'youth') {
      return cluster === 'sat-pha-liem-tham'
        ? `Chuyển hóa độ sắc và xung lực của ${starNames} tại ${place} thành kỷ luật học sâu một nghề mũi nhọn, tránh để phản ứng nóng làm đứt mạch tích lũy trước tuổi 25.`
        : `Rèn năng lực lõi khớp với khí chất ${starNames} tại ${place} qua các dự án thực hành có phản hồi đo được, dựng nền tự chủ vững trước ngưỡng 30.`;
    }
    if (lifeStage === 'mature') {
      return `Đưa độ chín trải nghiệm của ${starNames} tại ${place} vào vai trò dẫn dắt và truyền nghề, chủ động cắt giảm các đầu việc tiêu hao không còn thiết yếu.`;
    }
    if (lifeStage === 'consolidating') {
      return `Dùng bản lĩnh của ${starNames} tại ${place} để chuẩn hóa phương pháp cá nhân, chuyển trọng tâm từ tự xoay xở sang điều phối hệ thống gọn và chắc.`;
    }
    if (cluster === 'sat-pha-liem-tham') {
      return `Dẫn xung lực cải tổ của ${starNames} tại ${place} vào một mục tiêu đột phá có mốc kiểm chứng rõ, tránh phá cấu trúc cũ khi chưa dựng xong nền thay thế.`;
    }
    if (cluster === 'cu-nhat') {
      return `Phát huy thế phân minh của ${starNames} tại ${place} bằng cách tách rạch ròi chuẩn mực công việc với cảm xúc cá nhân, nhờ đó uy tín tự thân tăng bền vững.`;
    }
    return `Khai thác chiều sâu của ${starNames} tại ${place} qua một nếp rèn luyện nhất quán, lấy thành quả thực chứng làm thước đo thay vì ôm đồm dàn trải.`;
  }

  if (id === 'nghe') {
    if (lifeStage === 'youth') {
      return `Nương theo chất sao ${starNames} tại ${place} để đào sâu một mũi nhọn chuyên môn thực chiến trong chặng tạo nền, lấy thành quả cụ thể từng bước làm thước đo.`;
    }
    if (lifeStage === 'mature') {
      return `Vận dụng uy tín tích lũy từ ${starNames} tại ${place} vào khâu cố vấn, thẩm định hoặc chuyển giao kinh nghiệm, tránh dàn trải sang các mảng đòi hỏi chạy sức mới.`;
    }
    if (cluster === 'sat-pha-liem-tham') {
      return `Đưa sức đột phá của ${starNames} tại ${place} vào bài toán cải tổ hoặc mở rộng hướng đi có giới hạn an toàn rõ, tránh đổi trục khi chưa chốt chuẩn mực đối chiếu.`;
    }
    if (firstStar === 'Thiên Lương' || firstStar === 'Thiên Cơ') {
      return `Phát huy thế mạnh phân tích và chuẩn mực của ${starNames} tại ${place} ở vai trò cố vấn, thẩm định chuẩn mực hoặc chuyên gia nòng cốt để xây uy tín đường dài.`;
    }
    return `Gắn năng lực điều phối của ${starNames} tại ${place} vào nề nếp hành sự minh bạch, củng cố vị thế tổ chức bằng độ tin cậy nhất quán.`;
  }

  if (id === 'tai-dien') {
    const age = spine?.nominalAge;
    if (lifeStage === 'mature' || (typeof age === 'number' && age >= 60)) {
      return `Nương theo tính chất của ${starNames} tại ${place} để ưu tiên bảo toàn vốn gốc, giữ tỷ trọng tài sản thanh khoản gọn và minh bạch hóa giấy tờ điền sản.`;
    }
    if (lifeStage === 'youth' || (typeof age === 'number' && age < 23)) {
      return `Tập thói quen ghi chép dòng tiền và dựng quỹ dự phòng cơ bản khớp với nhịp ${starNames} tại ${place}, coi kỷ luật tích lũy bền gốc sớm là nền tự chủ cho chặng trưởng thành kế tiếp.`;
    }
    if (typeof age === 'number' && age <= 30) {
      return `Nương theo sắc thái ${starNames} tại ${place} để vừa mở rộng năng lực sinh thu nhập vừa khóa chặt quỹ đệm, tạo đà vững cho chặng kiến tạo sự nghiệp và điền sản.`;
    }
    if (cluster === 'sat-pha-liem-tham') {
      return `Vì ${starNames} tại ${place} mang biên độ xoay vòng vốn mạnh, khóa chặt phần tích sản cốt lõi tách riêng khỏi phần vốn thử nghiệm cơ hội mới.`;
    }
    return `Bám nhịp tích tụ của ${starNames} tại ${place} để phân bổ dòng tiền đều tay vào tài sản bền gốc thay vì chạy theo biến động ngắn hạn.`;
  }

  if (id === 'tinh-cam') {
    if (lifeStage === 'youth') {
      return `Hiểu rõ sắc thái của ${starNames} tại ${place} giúp nhận diện tiêu chuẩn người đồng hành đồng điệu về giá trị sống và xây thói quen đối thoại thẳng thắn ngay từ sớm.`;
    }
    if (lifeStage === 'mature') {
      return `Nương theo độ đằm của ${starNames} tại ${place} để nuôi dưỡng sự thấu hiểu trong sinh hoạt thường nhật, chia sẻ nhẹ nhàng trách nhiệm gia đình cùng con cháu.`;
    }
    if (firstStar === 'Vũ Khúc' || firstStar === 'Thất Sát' || firstStar === 'Liêm Trinh') {
      return `Với tính nguyên tắc rõ của ${starNames} tại ${place}, chủ động mềm hóa cách góp ý và ghi nhận nỗ lực thực tế của nửa kia để tránh căng thẳng vì chuẩn mực quá cứng.`;
    }
    if (firstStar === 'Thiên Đồng' || firstStar === 'Thái Âm') {
      return `Khai thác sự ấm áp của ${starNames} tại ${place} bằng thói quen lắng nghe đều đặn và thống nhất sớm việc chung thay vì dồn nén khác biệt nhỏ.`;
    }
    return `Tận dụng tinh thần trách nhiệm của ${starNames} tại ${place} để phân công việc gia đạo minh bạch, giữ sự tôn trọng ngang hàng trước mọi quyết định lớn.`;
  }

  // theo-nam — anchored directly to actual Đại Hạn palace + Lưu Niên palace + primary star + Tứ Hóa polarity (ZERO cross-chart clones!)
  const lnPalace = spine?.activeLuuNienPalace;
  const lnLabel = lnPalace ? `cung ${lnPalace.palaceName} (${lnPalace.branchVi})` : `nhịp năm ${targetYear ?? 'nay'}`;
  const axisBranches = new Set([
    palace.branchIndex,
    getXungChieuIndex(palace.branchIndex),
    ...getTamHopIndices(palace.branchIndex),
  ]);
  const hasDynamicKy = Boolean(
    spine &&
      [...spine.daiHanSihua, ...spine.luuNienSihua].some(
        (t) => t.transformVi === 'Hóa Kỵ' && t.branchIndex !== undefined && axisBranches.has(t.branchIndex),
      ),
  );
  const hasDynamicLocKhoa = Boolean(
    spine &&
      [...spine.daiHanSihua, ...spine.luuNienSihua].some(
        (t) =>
          (t.transformVi === 'Hóa Lộc' || t.transformVi === 'Hóa Khoa') &&
          t.branchIndex !== undefined &&
          axisBranches.has(t.branchIndex),
      ),
  );
  const sihuaPolarityTail = hasDynamicKy
    ? ' và rà chặt điểm nhạy Hóa Kỵ'
    : hasDynamicLocKhoa
      ? ' để biến lực Tứ Hóa thành thành quả rõ'
      : '';

  if (lifeStage === 'mature') {
    return `Bám tính chất ${starNames} tại ${place}, chọn việc trọng tâm vừa sức hậu vận khi Lưu Niên qua ${lnLabel}${sihuaPolarityTail}.`;
  }
  if (palace.palaceName === 'Phu Thê') {
    return `Theo thế ${starNames} tại ${place}, giữ rành mạch cam kết gia đạo – cộng tác song song biến chuyển tại ${lnLabel}${sihuaPolarityTail}.`;
  }
  if (palace.palaceName === 'Tử Tức') {
    return `Nương sức khởi phát của ${starNames} tại ${place} để triển khai từng hướng mới gọn gàng, khớp nhịp ${lnLabel}${sihuaPolarityTail}.`;
  }
  if (palace.palaceName === 'Phụ Mẫu') {
    return `Khai thác tính mạch lạc của ${starNames} tại ${place} để học hỏi cố vấn và chuẩn hóa nền nếp khi Lưu Niên chạm ${lnLabel}${sihuaPolarityTail}.`;
  }
  if (palace.palaceName === 'Quan Lộc' || palace.palaceName === 'Tài Bạch' || palace.palaceName === 'Điền Trạch') {
    const dhSphere = getPalaceSpherePhrase(palace.palaceName, 'theo-nam', true);
    return `Tận dụng thế ${starNames} tại ${place} dứt điểm ưu tiên về ${dhSphere}, phối nhịp cùng ${lnLabel}${sihuaPolarityTail}.`;
  }
  const dhSphere = getPalaceSpherePhrase(palace.palaceName, 'theo-nam', true);
  return `Bám mũi nhọn ${starNames} tại ${place} quanh ${dhSphere}, giữ tiến độ khớp ${lnLabel}${sihuaPolarityTail}.`;
}

/**
 * Collects genuine friction factors on the focus palace + Tam Phương:
 * - Pure Phụ tinh sát/bại (NEVER Chính tinh!)
 * - STRICT LAYER SCOPING (Gen-3 P0/DQ1):
 *   - Ch 1–4 (`id !== 'theo-nam'`): ONLY natal `banMenhSihua` (`Hóa Kỵ`)! NEVER leak Đại Hạn / Lưu Niên Hóa Kỵ!
 *   - Ch 6 (`id === 'theo-nam'`): may include Đại Hạn / Lưu Niên `Hóa Kỵ`, ALWAYS explicitly layer-qualified!
 */
function collectAxisFrictionFactors(
  id: CoreChapterDomain,
  primary: TopicPalaceInput | undefined,
  tp: ReadingTamPhuongSnapshot | undefined,
  spine: ChartNarrativeSpineV2,
  targetYear?: number,
  silo: ReadingSiloId = 'nam-phai',
): string[] {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const factors: string[] = [];
  const seen = new Set<string>();
  const add = (label: string) => {
    const clean = label.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      factors.push(clean);
    }
  };

  // 1. Resident pure sát/bại tinh in primary palace (SKIP for bac-phai-phi-tinh!)
  if (primary && !isBacPhai) {
    for (const s of extractResidentPhuTinh(primary, 'sat', silo)) {
      add(extractBaseStarName(s));
    }
  }

  // 2. Hóa Kỵ hitting this axis — STRICTLY natal for Ch 1–4; layer-qualified for Ch 6!
  if (primary) {
    const opp = getXungChieuIndex(primary.branchIndex);
    const [t1, t2] = getTamHopIndices(primary.branchIndex);
    const axis = new Set([primary.branchIndex, opp, t1, t2]);

    const natalKy = spine.banMenhSihua.filter(
      (t) => t.transformVi === 'Hóa Kỵ' && t.branchIndex !== undefined && axis.has(t.branchIndex),
    );
    for (const ky of natalKy) {
      add(formatSihuaHostLabel(ky.starName, 'Hóa Kỵ'));
    }

    if (id === 'theo-nam') {
      const dhKy = spine.daiHanSihua.filter(
        (t) => t.transformVi === 'Hóa Kỵ' && t.branchIndex !== undefined && axis.has(t.branchIndex),
      );
      for (const ky of dhKy) {
        const base = formatSihuaHostLabel(ky.starName, 'Hóa Kỵ');
        if (!seen.has(base)) {
          add(`${base} (Đại Hạn)`);
        }
      }
      const lnKy = spine.luuNienSihua.filter(
        (t) => t.transformVi === 'Hóa Kỵ' && t.branchIndex !== undefined && axis.has(t.branchIndex),
      );
      for (const ky of lnKy) {
        const base = formatSihuaHostLabel(ky.starName, 'Hóa Kỵ');
        if (!seen.has(base) && !seen.has(`${base} (Đại Hạn)`)) {
          add(`${base} (Lưu Niên${targetYear ? ` ${targetYear}` : ''})`);
        }
      }
    }
  }

  // 3. Pure Phụ tinh sát/bại from Tam Phương snapshot (SKIP for bac-phai-phi-tinh!)
  if (tp && !isBacPhai) {
    for (const s of filterPurePhuTinhLabels(tp.satBaiTinhVi, 'sat', silo)) {
      add(extractBaseStarName(s));
    }
  }

  return factors.slice(0, 3);
}

const RETIRED_OR_CLONED_CUE_RE =
  /Chủ động nhận trách nhiệm|Lập kế hoạch năm dựa trên bức tranh tổng thể|Điều phối dòng tiền|quỹ thời gian dành cho bạn đời|Giữ nhịp phát triển đều đặn và đối chiếu thêm chính tinh|Rà soát lại danh sách đầu việc cốt lõi mỗi tháng|Chừa sẵn khoảng thời gian dự phòng cho các mốc chuyển nhịp|Ưu tiên hoàn tất dứt điểm hai đầu việc trọng tâm|Giữ tách bạch lớp tài sản phòng vệ với dòng vốn luân chuyển/i;

// ---------------------------------------------------------------------------
// Strict Advice-Star Grounding Catalog & Invariant (Gen-4 P1-4)
// ---------------------------------------------------------------------------

const GROUNDED_STAR_CATALOG: readonly string[] = [
  // 14 Chính tinh
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân',
  // Sát tinh / Bại tinh / Hình Kỵ
  'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp',
  'Thiên Hình', 'Kiếp Sát', 'Hóa Kỵ', 'Thiên Không', 'Tang Môn', 'Bạch Hổ',
  'Thiên Khốc', 'Thiên Hư', 'Đại Hao', 'Tiểu Hao', 'Cô Thần', 'Quả Tú',
  'Phá Toái', 'Phục Binh', 'Quan Phủ', 'Lưu Hà', 'Thiên Riêu', 'Thiên Diêu', 'Địa Võng',
  'Thiên La', 'Đẩu Quân', 'Tử Phù', 'Trực Phù', 'Bệnh Phù', 'Điếu Khách',
  // Cát tinh / Tứ Hóa / Trợ tinh
  'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Lộc Tồn', 'Thiên Mã',
  'Tả Phù', 'Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt',
  'Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Thiên Hỉ', 'Long Trì', 'Phượng Các', 'Hoa Cái', 'Tam Thai',
  'Bát Tọa', 'Ân Quang', 'Thiên Quý', 'Thai Phụ', 'Phong Cáo', 'Quốc Ấn', 'Đường Phù', 'Thanh Long',
  'Thiên Đức', 'Nguyệt Đức',
  'Tướng Quân', 'Thiên Giải', 'Địa Giải', 'Giải Thần', 'Thiên Quan', 'Thiên Phúc',
  'Tuần Trung', 'Triệt Lộ', 'Tuần', 'Triệt',
];

const UNIQUE_GROUNDED_STARS = [...new Set(GROUNDED_STAR_CATALOG)].sort((a, b) => b.length - a.length);

function escapeStarRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const GROUNDED_STAR_RE_MAP = new Map<string, RegExp>(
  UNIQUE_GROUNDED_STARS.map((s) => [
    s,
    new RegExp(`(?<![\\p{L}\\p{N}])${escapeStarRe(s)}(?![\\p{L}\\p{N}])`, 'u'),
  ]),
);

function findMentionedStarsInText(text: string): string[] {
  const found: string[] = [];
  let remaining = text;
  for (const st of UNIQUE_GROUNDED_STARS) {
    const re = GROUNDED_STAR_RE_MAP.get(st)!;
    if (re.test(remaining)) {
      found.push(st);
      if (st === 'Tuần Trung' || st === 'Triệt Lộ') {
        remaining = remaining.replace(new RegExp(re.source, 'gu'), ' ');
      }
    }
  }
  return found;
}

function isStarIntroducedInSections(starName: string, sectionsText: string): boolean {
  const re = GROUNDED_STAR_RE_MAP.get(starName);
  if (re && re.test(sectionsText)) return true;
  if (starName === 'Tuần Trung') return GROUNDED_STAR_RE_MAP.get('Tuần')!.test(sectionsText);
  if (starName === 'Triệt Lộ') return GROUNDED_STAR_RE_MAP.get('Triệt')!.test(sectionsText);
  if (starName === 'Tuần') return GROUNDED_STAR_RE_MAP.get('Tuần Trung')!.test(sectionsText);
  if (starName === 'Triệt') return GROUNDED_STAR_RE_MAP.get('Triệt Lộ')!.test(sectionsText);
  if (starName === 'Tả Phù') return GROUNDED_STAR_RE_MAP.get('Tả Phụ')!.test(sectionsText);
  if (starName === 'Tả Phụ') return GROUNDED_STAR_RE_MAP.get('Tả Phù')!.test(sectionsText);
  if (starName === 'Thiên Hỉ') return GROUNDED_STAR_RE_MAP.get('Thiên Hỷ')!.test(sectionsText);
  if (starName === 'Thiên Hỷ') return GROUNDED_STAR_RE_MAP.get('Thiên Hỉ')!.test(sectionsText);
  if (starName === 'Thiên Diêu') return GROUNDED_STAR_RE_MAP.get('Thiên Riêu')!.test(sectionsText);
  if (starName === 'Thiên Riêu') return GROUNDED_STAR_RE_MAP.get('Thiên Diêu')!.test(sectionsText);
  return false;
}

function describeFrictionStarPlacement(
  factorLabel: string,
  primary: TopicPalaceInput | undefined,
  allPalaces: readonly TopicPalaceInput[],
  spine: ChartNarrativeSpineV2,
  silo: ReadingSiloId = 'nam-phai',
  bacPhaiContext?: BacPhaiContextInput,
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  if (isBacPhai && primary && bacPhaiContext && /^Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)$/i.test(factorLabel.trim())) {
    const ht = (bacPhaiContext.selfTransforms ?? []).find(
      (st) => st.branchIndex === primary.branchIndex && st.kind === 'huong_tam' && st.transform === factorLabel.trim(),
    );
    if (ht) {
      const oppPalace =
        allPalaces.length >= 12 ? findPalaceByBranch(allPalaces, getXungChieuIndex(primary.branchIndex)) : undefined;
      if (oppPalace) {
        return `mạch ${ht.transform} phát từ đối cung ${oppPalace.palaceName} (${oppPalace.branchVi}) dẫn khí nhập ${primary.palaceName} qua ${ht.starName ?? 'tinh hệ bản cung'}`;
      }
    }
    const lt = (bacPhaiContext.selfTransforms ?? []).find(
      (st) => st.branchIndex === primary.branchIndex && st.kind === 'ly_tam' && st.transform === factorLabel.trim(),
    );
    if (lt) {
      return `mạch ${lt.transform} tự phát từ ${primary.palaceName} (${primary.branchVi}) qua ${lt.starName ?? 'tinh hệ bản cung'}`;
    }
  }
  const baseName = extractBaseStarName(factorLabel);
  if (factorLabel.includes('Hóa Kỵ')) {
    const isDh = /\(Đại [Hh]ạn\)|\(Đại [Vv]ận\)/.test(factorLabel);
    const isLn = /\(Lưu Niên/.test(factorLabel);
    const list = isDh ? spine.daiHanSihua : isLn ? spine.luuNienSihua : spine.banMenhSihua;
    const hit = list.find((t) => t.transformVi === 'Hóa Kỵ' && factorLabel.startsWith(t.starName));
    if (hit && primary && hit.branchIndex === primary.branchIndex) {
      return `${factorLabel} đóng ngay tại ${primary.palaceName}`;
    }
    if (hit?.palaceName) {
      return isBacPhai
        ? `${factorLabel} tác động từ ${hit.palaceName}`
        : `${factorLabel} hội chiếu từ ${hit.palaceName}`;
    }
    return `${factorLabel} tác động lên trục`;
  }
  if (primary && primary.minorStars.some((s) => starNameMatchesBacPhai(s.name, baseName))) {
    return `${baseName} tọa thủ tại ${primary.palaceName}`;
  }
  if (primary && allPalaces.length >= 12) {
    const opp = getXungChieuIndex(primary.branchIndex);
    if (isBacPhai) {
      const oppPalace = findPalaceByBranch(allPalaces, opp);
      if (oppPalace && oppPalace.minorStars.some((s) => starNameMatchesBacPhai(s.name, baseName))) {
        return `${baseName} từ đối cung ${oppPalace.palaceName} (${oppPalace.branchVi}) xung chiếu`;
      }
    } else {
      const [t1, t2] = getTamHopIndices(primary.branchIndex);
      for (const idx of [opp, t1, t2]) {
        const p = findPalaceByBranch(allPalaces, idx);
        if (p && p.minorStars.some((s) => starNameMatchesBacPhai(s.name, baseName))) {
          const rel = idx === opp ? 'xung chiếu' : 'hội chiếu';
          return `${baseName} ${rel} từ ${p.palaceName}`;
        }
      }
    }
  }
  return isBacPhai
    ? `${factorLabel} tác động qua trục cung vị đối ứng và mạch Phi Tứ Hóa`
    : `${factorLabel} hội chiếu về trục`;
}

function factorIsIntroducedInSections(factorLabel: string, sectionsText: string): boolean {
  const stars = findMentionedStarsInText(factorLabel);
  if (stars.length === 0) return true;
  return stars.every((s) => isStarIntroducedInSections(s, sectionsText));
}

const ADVICE_STOP_WORDS_VI: ReadonlySet<string> = new Set([
  'và', 'của', 'các', 'cho', 'với', 'trong', 'khi', 'để', 'là', 'có', 'được', 'một', 'những',
  'trên', 'tại', 'này', 'hơn', 'theo', 'từng', 'ở', 'về', 'hay', 'hoặc', 'đến', 'từ', 'sẽ',
  'cần', 'nên', 'không', 'tránh', 'giữ', 'ưu', 'tiên', 'thực', 'hành', 'hạn', 'chế', 'cung',
  'trục', 'năm', 'nay', 'việc', 'làm', 'người', 'mọi', 'rõ', 'ràng', 'thay', 'vì', 'lên',
  'ra', 'vào', 'sang', 'qua', 'lại', 'đang', 'như', 'càng', 'giúp', 'tạo', 'bằng', 'chủ',
]);

const ADVICE_TOPIC_BUCKETS: readonly { readonly id: string; readonly re: RegExp }[] = [
  {
    id: 'real_estate_trade',
    re: /mua\s+bán\s+(?:nhà\s+đất|bất\s+động\s+sản|điền\s+sản)|giao\s+dịch\s+(?:nhà\s+đất|bất\s+động\s+sản|điền\s+sản)|mua\s+(?:nhà|đất)|bán\s+(?:nhà|đất)/iu,
  },
  {
    id: 'all_in_capital',
    re: /dồn\s+(?:toàn\s+bộ|hết|tất\s+cả|toàn\s+lực)|tất\s+tay|dồn\s+vốn\s+vào\s+một|một\s+thương\s+vụ\s+duy\s+nhất|một\s+kênh\s+duy\s+nhất/iu,
  },
  {
    id: 'liquidity_reserve',
    re: /quỹ\s+dự\s+phòng|tách\s+(?:riêng\s+)?quỹ|tỷ\s+trọng\s+tiền\s+mặt|bảo\s+toàn\s+vốn\s+gốc/iu,
  },
  {
    id: 'written_contract',
    re: /bằng\s+văn\s+bản|điều\s+khoản\s+(?:giao\s+dịch|hợp\s+đồng)|tiêu\s+chí\s+nghiệm\s+thu/iu,
  },
  {
    id: 'calm_dialogue',
    re: /đối\s+thoại\s+(?:mềm|thẳng\s+thắn|rõ\s+ràng)|gỡ\s+nút\s+thắt|lắng\s+nghe\s+(?:đều\s+đặn|sâu)/iu,
  },
];

function extractAdviceTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !ADVICE_STOP_WORDS_VI.has(w));
}

function areAdviceItemsSemanticallyDuplicate(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (fingerprintText(a) === fingerprintText(b)) return true;

  // 1. Canonical advice-topic signature match (eliminates synonym-level doubles like Chart 2 `mua bán nhà đất` & Chart 3 `dồn toàn bộ` / `dồn hết`)
  for (const bucket of ADVICE_TOPIC_BUCKETS) {
    if (bucket.re.test(a) && bucket.re.test(b)) return true;
  }

  // 2. Content-word overlap & bigram similarity
  const toksA = extractAdviceTokens(a);
  const toksB = extractAdviceTokens(b);
  if (toksA.length < 3 || toksB.length < 3) return false;

  const setA = new Set(toksA);
  const setB = new Set(toksB);
  let sharedWords = 0;
  for (const t of setA) {
    if (setB.has(t)) sharedWords++;
  }
  const minSize = Math.min(setA.size, setB.size);
  const unionSize = setA.size + setB.size - sharedWords;
  if (minSize > 0 && sharedWords / minSize >= 0.55) return true;
  if (unionSize > 0 && sharedWords / unionSize >= 0.42) return true;

  const bigramsA = new Set<string>();
  for (let i = 0; i + 1 < toksA.length; i++) bigramsA.add(`${toksA[i]} ${toksA[i + 1]}`);
  let sharedBigrams = 0;
  for (let i = 0; i + 1 < toksB.length; i++) {
    if (bigramsA.has(`${toksB[i]} ${toksB[i + 1]}`)) sharedBigrams++;
  }
  const minBigrams = Math.min(bigramsA.size, Math.max(0, toksB.length - 1));
  if (sharedBigrams >= 2 && minBigrams > 0 && sharedBigrams / minBigrams >= 0.32) return true;

  return false;
}

/**
 * Collapses duplicate `(relation, palace)` suffixes when multiple stars share the same
 * aspect palace, e.g. `["Hỏa Tinh xung chiếu từ Phúc Đức", "Linh Tinh xung chiếu từ Phúc Đức"]`
 * -> `"Hỏa Tinh và Linh Tinh cùng xung chiếu từ Phúc Đức"`.
 */
function groupFrictionPlacementsVi(placements: readonly string[]): string {
  const grouped: { readonly suffix: string; readonly stars: string[] }[] = [];
  const ungrouped: string[] = [];
  const relRe = /^(.+?)\s+((?:tọa thủ tại|đóng ngay tại|xung chiếu từ|hội chiếu từ)\s+.+)$/i;
  for (const p of placements) {
    const m = p.trim().match(relRe);
    if (!m) {
      ungrouped.push(p.trim());
      continue;
    }
    const starPart = m[1]!.trim();
    const suffix = m[2]!.trim();
    const existing = grouped.find((g) => g.suffix.toLowerCase() === suffix.toLowerCase());
    if (existing) {
      if (!existing.stars.includes(starPart)) existing.stars.push(starPart);
    } else {
      grouped.push({ suffix, stars: [starPart] });
    }
  }
  const merged = grouped.map((g) =>
    g.stars.length >= 2 ? `${joinListVi(g.stars)} cùng ${g.suffix}` : `${g.stars[0]} ${g.suffix}`,
  );
  return joinListVi([...merged, ...ungrouped]);
}

function buildFrictionGroundingSentence(
  id: CoreChapterDomain,
  primary: TopicPalaceInput | undefined,
  placements: readonly string[],
): string {
  const palaceName = primary?.palaceName ?? 'này';
  const placementText = groupFrictionPlacementsVi(placements);
  const v = (primary?.branchIndex ?? 0) % 3;
  const templates: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
    'ban-than': [
      `Xét riêng lực cản nội tại quanh trục ${palaceName}, ${placementText} nhắc giữ nhịp cương–nhu điều tiết thay vì phản ứng theo cảm tính tức thời`,
      `Ở chiều ma sát trên trục ${palaceName}, sự hiện diện của ${placementText} đòi hỏi chậm một nhịp để đối soát dữ kiện trước khi chốt lựa chọn`,
      `Điểm thử thách trên trục bản mệnh nằm ở ${placementText}, tạo sức ép buộc phải lọc kỹ ưu tiên cốt lõi`,
    ],
    nghe: [
      `Về mặt trở lực nghề nghiệp tại trục ${palaceName}, ${placementText} lưu ý cần chốt chuẩn mực phối hợp minh bạch giữa các bên`,
      `Ở lớp ma sát công việc quanh ${palaceName}, ${placementText} nhắc phân định rõ phạm vi trách nhiệm trước khi gánh thêm việc phụ`,
      `Lực va đập cần chế hóa trên trục sự nghiệp đến từ ${placementText}, đòi hỏi rõ ràng từng chặng đối chiếu thực chất`,
    ],
    'tai-dien': [
      `Ở chiều hao tán trên trục ${palaceName}, ${placementText} nhắc đối soát chặt điều khoản giao dịch và biên thanh khoản`,
      `Điểm nhạy về dòng tiền quanh ${palaceName} nằm ở ${placementText}, cần tách riêng quỹ dự phòng trước khi xuất vốn`,
      `Lực cản đáng lưu tâm trên trục tài sản đến từ ${placementText}, đòi hỏi xác minh kỹ nguồn thu và giấy tờ thực tế`,
    ],
    'tinh-cam': [
      `Ở chiều thử thách cảm xúc quanh ${palaceName}, ${placementText} nhắc giữ đối thoại thẳng thắn và tránh suy đoán một chiều`,
      `Điểm dễ sinh lệch nhịp trên trục ${palaceName} gắn với ${placementText}, cần hóa giải sớm những khác biệt trong sinh hoạt chung`,
      `Ma sát đáng lưu ý trên trục gia đạo đến từ ${placementText}, đòi hỏi sự kiên nhẫn và tôn trọng ranh giới hai phía`,
    ],
    'theo-nam': [
      `Trên lớp lực cản của năm hạn quanh ${palaceName}, ${placementText} nhắc tiến thoái hợp thời và dự phòng phương án ứng biến`,
      `Điểm ma sát nổi bật trong chu kỳ hạn tại ${palaceName} gắn với ${placementText}, cần tránh dồn quá nhiều cam kết vào một thời điểm`,
      `Sức ép vận trình trên trục ${palaceName} đến từ ${placementText}, đòi hỏi rà soát kỹ từng chặng trong năm`,
    ],
  };
  return ensureSentence(templates[id][v]!);
}

function buildCareerTimingByStarArchetype(
  primary: TopicPalaceInput | undefined,
  dhName: string,
  _dhSphere: string,
  targetYear: number,
  silo: ReadingSiloId = 'nam-phai',
): string {
  const dhTerm = silo === 'bac-phai-phi-tinh' ? 'Đại Vận' : 'Đại Hạn';
  if (!primary || primary.voChinhDieu || primary.majorStars.length === 0) {
    return `Bám sát nề nếp tập thể và củng cố thành quả từng chặng trên nền ${dhTerm} cung ${dhName} năm ${targetYear}.`;
  }
  const starNames = primary.majorStars.map((s) => s.name).join(' – ');
  const names = primary.majorStars.map((s) => s.name);
  const cluster = classifyStarCluster(primary);

  if (names.includes('Thiên Lương')) {
    return `Chọn lọc việc xứng tầm năm ${targetYear} theo nhịp ${dhTerm} cung ${dhName}, chuyển giao việc vụn thay vì tự ôm đồm ngoài trục ${starNames}.`;
  }
  if (names.some((n) => n === 'Tử Vi' || n === 'Thiên Phủ' || n === 'Thiên Tướng' || n === 'Vũ Khúc')) {
    return `Phân quyền rành mạch và giữ kỷ luật quản trị của ${starNames} khớp với nhịp ${dhTerm} cung ${dhName} năm ${targetYear}.`;
  }
  if (cluster === 'sat-pha-liem-tham') {
    return `Dồn sức thực chiến của ${starNames} vào một mục tiêu đột phá có hạn định rõ trong năm ${targetYear} trên nền ${dhTerm} cung ${dhName}.`;
  }
  if (names.some((n) => n === 'Thiên Cơ' || n === 'Thái Âm' || n === 'Thiên Đồng')) {
    return `Chuẩn hóa quy trình và giữ tiến độ ổn định nhờ sự chỉn chu của ${starNames} suốt năm ${targetYear} dưới nền ${dhTerm} cung ${dhName}.`;
  }
  if (names.some((n) => n === 'Cự Môn' || n === 'Thái Dương')) {
    return `Giữ trao đổi minh bạch và phân rõ trách nhiệm phối hợp của ${starNames} trong năm ${targetYear} theo nhịp ${dhTerm} cung ${dhName}.`;
  }
  return `Tập trung năng lực của ${starNames} vào một mũi việc dựng uy tín bền trước khi mở thêm nhánh mới trên nền ${dhTerm} cung ${dhName} năm ${targetYear}.`;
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
  readonly sectionsText: string;
  readonly siloRules?: readonly SiloMatchedRuleInput[] | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
}): {
  readonly practicalImplicationVi: string;
  readonly guidanceBulletsVi: readonly string[];
  readonly groundingSentenceVi?: string | undefined;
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
    sectionsText,
    siloRules = [],
    bacPhaiContext,
  } = params;
  const primary = palaces[0];
  const stageOrAge = spine.nominalAge ?? spine.lifeStage;
  const isBacPhai = silo === 'bac-phai-phi-tinh';

  const YOUTH_ONLY_CUE_RE =
    /giai đoạn đầu|tích lũy.*(?:kỹ năng|tạo đà)|tạo đà về sau|đốt cháy giai đoạn|khởi đầu sự nghiệp/i;

  // Ch6 Anti-Clone Guard for non-Nam-Phái silos: NEVER recycle Ch4 static `actionableAdviceVi` into Ch6!
  const effectiveSiloRulesForPractical =
    silo !== 'nam-phai' && id === 'theo-nam'
      ? siloRules.filter(isDynamicTimingSiloRule)
      : siloRules;

  // Counterfactual-isolated practicalImplicationVi: derives ONLY from tuviRules, primary palaces,
  // baziBlock existence (not text copy), silo, lifeStage, targetYear.
  // Filters out youth-only cues on mature charts, cloned Barnum cues, and `bạn đời` on youth charts!
  const ruleCues =
    silo === 'nam-phai'
      ? tuviRules
          .filter((r) => !/Giờ sinh[–-]cung Mệnh/i.test(r.term) && !r.ruleId.includes('16.3.1'))
          // Ch 6 Star Priority Hierarchy: never let minor Bác Sĩ ring `Tướng Quân` cue headline `theo-nam` implication ahead of major stars / Song Kỵ / Kình Dương!
          .filter((r, _idx, arr) =>
            id !== 'theo-nam' ||
            (!isMinorBacSiHeadlineRule(r) && !isTuongQuanAnnualRule(r)) ||
            arr.every((other) => isMinorBacSiHeadlineRule(other) || isTuongQuanAnnualRule(other) || !other.practicalCueVi || other.practicalCueVi.trim().length <= 15),
          )
          .map((r) =>
            r.practicalCueVi
              ? calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.practicalCueVi), r.palace, stageOrAge)
              : '',
          )
          .filter((c) => {
            if (c.length <= 15) return false;
            if (isBareLeadInStub(c)) return false;
            if (RETIRED_OR_CLONED_CUE_RE.test(c)) return false;
            if (spine.lifeStage === 'youth' && /bạn đời/i.test(c)) return false;
            if (chapterLedger.emittedFingerprints.has(fingerprintText(c))) return false;
            if ((spine.lifeStage === 'mature' || spine.lifeStage === 'consolidating') && YOUTH_ONLY_CUE_RE.test(c)) {
              return false;
            }
            return true;
          })
      : effectiveSiloRulesForPractical
          .map((r) =>
            r.actionableAdviceVi
              ? calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.actionableAdviceVi), r.palace, stageOrAge)
              : '',
          )
          .filter((c) => {
            if (c.length <= 15) return false;
            if (isBareLeadInStub(c)) return false;
            if (RETIRED_OR_CLONED_CUE_RE.test(c)) return false;
            if (spine.lifeStage === 'youth' && /bạn đời/i.test(c)) return false;
            if (chapterLedger.emittedFingerprints.has(fingerprintText(c))) return false;
            if ((spine.lifeStage === 'mature' || spine.lifeStage === 'consolidating') && YOUTH_ONLY_CUE_RE.test(c)) {
              return false;
            }
            return true;
          });
  const uniqueCues: string[] = [];
  for (const cue of ruleCues) {
    if (!uniqueCues.some((u) => areAdviceItemsSemanticallyDuplicate(u, cue))) {
      uniqueCues.push(cue);
    }
    if (uniqueCues.length >= 2) break;
  }

  const practicalSentences: string[] = [];
  if (silo !== 'nam-phai' && id === 'theo-nam') {
    practicalSentences.push(
      buildSiloAnnualPracticalImplicationVi(silo, primary, spine, baziBlock, timing, targetYear, bacPhaiContext),
    );
  } else if (uniqueCues.length > 0) {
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

  if (!isBacPhai && primary && uniqueCues.length > 0 && id !== 'theo-nam') {
    if (primary.tuanTrung || primary.trietLo) {
      const ttAction =
        spine.lifeStage === 'mature'
          ? `Ở mốc ${typeof spine.nominalAge === 'number' ? `${spine.nominalAge} tuổi Âm` : 'hậu vận'}, dấu ấn ${palaceMarkLabel(primary)} tại ${palaceLabelShort(primary)} nhắc ưu tiên sự thư thái và bảo toàn chuẩn mực đã gây dựng.`
          : `Vì ${palaceLabelShort(primary)} có ${palaceMarkLabel(primary)} án ngữ, chia kế hoạch thành từng chặng có mốc đối chiếu rõ giúp đi qua độ trễ ban đầu vững vàng hơn.`;
      if (!practicalSentences.some((p) => areAdviceItemsSemanticallyDuplicate(p, ttAction))) {
        practicalSentences.push(ttAction);
      }
    } else if (primary.voChinhDieu || primary.majorStars.length === 0) {
      const vcdAction = `Với thế Vô Chính Diệu tại ${palaceLabelShort(primary)}, việc chọn đúng môi trường chuẩn mực và người đồng hành tin cậy đóng vai trò tạo điểm tựa thay vì tự gồng đơn độc.`;
      if (!practicalSentences.some((p) => areAdviceItemsSemanticallyDuplicate(p, vcdAction))) {
        practicalSentences.push(vcdAction);
      }
    }
  }

  const practicalImplicationVi = trimSentenceListToWordBudget(practicalSentences, 36);

  // Bắc Phái Phi Tinh: dedicated authentic Phi Tinh / Lai Nhân Cung / Tự Hóa action bullets
  // (decoupled 100% from Nam Phái / Toàn Thư bullet templates!)
  if (isBacPhai) {
    const bpBullets = buildBacPhaiGuidanceBullets({
      id,
      palaces,
      allPalaces,
      spine,
      timing,
      targetYear,
      bacPhaiContext,
    });
    return {
      practicalImplicationVi,
      guidanceBulletsVi: bpBullets.slice(0, 3),
    };
  }

  // Build 3 concrete, mechanism-specific, star-grounded, lifeStage-calibrated bullets!
  const bullets: string[] = [];

  // Bullet 1: Star/VCD Mechanism × LifeStage × Domain
  if (primary) {
    bullets.push(buildStarMechanismBullet(id, primary, spine.lifeStage, spine, targetYear));
  } else if (uniqueCues[1]) {
    bullets.push(trimClauseToWordBudget(uniqueCues[1], 28));
  }

  // Bullet 2: Strictly Grounded Friction Factors (ZERO unintroduced sát tinh; ZERO non-18-star sát tinh in bac-phai-phi-tinh!)
  const tp =
    !isBacPhai &&
    chapterEvidence?.tamPhuong &&
    primary &&
    chapterEvidence.tamPhuong.focusBranchIndex === primary.branchIndex
      ? chapterEvidence.tamPhuong
      : primary
        ? buildTamPhuongFromPalaces(primary, allPalaces, palaceAgeByBranch, silo)
        : undefined;
  const allFrictionFactors = collectAxisFrictionFactors(id, primary, tp, spine, targetYear, silo);
  const alreadyIntroducedFactors = allFrictionFactors.filter((f) =>
    factorIsIntroducedInSections(f, sectionsText),
  );

  // Prefer factors ALREADY introduced in `sections`. Only if none are yet introduced, introduce up to 2
  // with their exact chart placement (`tọa thủ` / `hội chiếu`) in `interactionsSection` first!
  let groundingSentenceVi: string | undefined;
  let frictionFactors: string[];
  if (alreadyIntroducedFactors.length > 0) {
    frictionFactors = alreadyIntroducedFactors;
  } else if (allFrictionFactors.length > 0) {
    frictionFactors = allFrictionFactors.slice(0, 2);
    const placements = frictionFactors.map((f) =>
      describeFrictionStarPlacement(f, primary, allPalaces, spine, silo, bacPhaiContext),
    );
    groundingSentenceVi = buildFrictionGroundingSentence(id, primary, placements);
  } else {
    frictionFactors = [];
  }

  if (frictionFactors.length > 0) {
    const factorText = joinListVi(frictionFactors);
    const cluster = classifyStarCluster(primary);
    const bVar = (primary?.branchIndex ?? 0) % 2;
    const satBullet = (() => {
      switch (id) {
        case 'ban-than':
          if (spine.lifeStage === 'youth') {
            return `Tạm lùi một nhịp để cân nhắc kỹ trước quyết định lớn mỗi khi ${factorText} kích động tâm lý tranh thắng.`;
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
          return cluster === 'sat-pha-liem-tham'
            ? `Chốt rõ chuẩn mực đối chiếu và giới hạn an toàn bằng văn bản để sức ép ${factorText} không làm lệch nhịp việc lớn.`
            : bVar === 0
              ? `Thống nhất sớm phạm vi trách nhiệm với đồng sự nhằm chặn ma sát phát sinh quanh ${factorText}.`
              : `Phân định rành mạch trách nhiệm trao nhận và mốc rà soát định kỳ để giảm nhiễu công việc từ ${factorText}.`;
        case 'tai-dien':
          if (spine.lifeStage === 'youth') {
            return `Hạn chế vay mượn cảm tính và đối soát kỹ mọi khoản chi bất thường gắn với điểm nhạy ${factorText}.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Rà soát chặt giấy tờ sở hữu điền sản và giữ tỷ trọng tiền mặt an toàn trước biến động từ ${factorText}.`;
          }
          return cluster === 'sat-pha-liem-tham'
            ? `Giữ chừng mực khi xuất vốn cho từng đợt đầu tư và dự phòng thanh khoản trước rung lắc đến từ ${factorText}.`
            : `Đọc kỹ điều khoản giao dịch và tách quỹ dự phòng riêng để đứng vững trước lực hao từ ${factorText}.`;
        case 'tinh-cam':
          if (spine.lifeStage === 'youth') {
            return `Giữ ranh giới cảm xúc lành mạnh và trao đổi thẳng thắn về kỳ vọng để tránh hiểu lầm tích tụ quanh ${factorText}.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Giữ nhịp trò chuyện nhẹ nhàng, lắng nghe sâu để hóa giải những khác biệt nhỏ gắn với ${factorText} trong sinh hoạt gia đình.`;
          }
          return bVar === 0
            ? `Gỡ nút thắt đối thoại ngay khi mới chớm bất đồng, không để áp lực bên ngoài hòa vào điểm nhạy ${factorText} trong đời sống chung.`
            : `Giữ quy ước nói thẳng trên tinh thần tôn trọng để lực va chạm từ ${factorText} không biến thành khoảng lặng kéo dài.`;
        case 'theo-nam': {
          if (spine.lifeStage === 'youth') {
            return `Chừa khoảng trống thời gian và sức học cho những tháng cao điểm khi ${factorText} kích hoạt trên trục hạn.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Tinh giản các lịch trình dễ phát sinh va chạm và giữ nhịp sinh hoạt vững vàng quanh các mốc chịu tác động của ${factorText}.`;
          }
          if (cluster === 'vcd') {
            return `Chuẩn bị phương án dự phòng rõ ràng cho biến số ngoại cảnh khi ${factorText} chạm trục hạn năm nay.`;
          }
          const dhPalaceName = primary?.palaceName ?? 'cung hạn';
          const lnPalaceName = spine.activeLuuNienPalace?.palaceName;
          const lnCue = lnPalaceName ? ` và biến số từ Lưu Niên ${lnPalaceName}` : '';
          if (dhPalaceName === 'Phu Thê') {
            return `Đặt rõ ranh giới thỏa thuận gia đạo – cộng tác trên trục Đại Hạn ${dhPalaceName}${lnCue}, không ký vội cam kết lớn khi ${factorText} kích hoạt.`;
          }
          if (dhPalaceName === 'Tử Tức') {
            return `Chia nhỏ lộ trình các dự án mới thuộc Đại Hạn ${dhPalaceName}${lnCue}, chừa quỹ thời gian kiểm soát phát sinh từ ${factorText}.`;
          }
          if (dhPalaceName === 'Tài Bạch' || dhPalaceName === 'Điền Trạch') {
            return `Giữ chừng mực xuất vốn và bảo toàn thanh khoản chủ động trên trục Đại Hạn ${dhPalaceName}${lnCue} trước áp lực từ ${factorText}.`;
          }
          return `Phân kỳ nguồn lực thành từng bước ngắn trên trục Đại Hạn ${dhPalaceName}${lnCue} và giữ quỹ đệm an toàn trước sức ép từ ${factorText}.`;
        }
      }
    })();
    bullets.push(ensureSentence(satBullet));
  } else if (!isBacPhai && primary && (primary.tuanTrung || primary.trietLo)) {
    bullets.push(
      spine.lifeStage === 'mature'
        ? `Với ${palaceMarkLabel(primary)} tại ${primary.palaceName}, duy trì nhịp làm việc điều độ và chọn lọc cam kết thật sự xứng đáng.`
        : `Phân kỳ mục tiêu trên trục ${primary.palaceName} thành từng chặng ngắn có mốc kiểm chứng để đi qua nhịp tiết chế của ${palaceMarkLabel(primary)}.`,
    );
  }

  // Bullet 3: Concrete Timing / Thân / Đại Hạn Palace-Meaning Action — crisp, non-truncatable, ZERO cloned sphere echoes!
  if (id === 'ban-than' && spine.thanPalace && spine.thanPalace.palaceName !== 'Mệnh') {
    const thanName = spine.thanPalace.palaceName;
    const thanBranch = spine.thanPalace.branchVi;
    const thanSphere = getPalaceSpherePhrase(thanName, 'ban-than', true);
    bullets.push(
      spine.lifeStage === 'youth'
        ? `Nuôi dưỡng sớm nền tảng cho cung Thân cư ${thanName} (${thanBranch}) ngay chặng tạo nền hiện tại để bước chuyển sau tuổi 30 diễn ra mượt mà.`
        : spine.thanPalace.branchIndex % 2 === 0
          ? `Lấy cung Thân cư ${thanName} (${thanBranch}) làm thước đo trung vận, chăm chút ${thanSphere} song hành cùng kỷ luật bản thân.`
          : `Soi chiếu định kỳ sang cung Thân cư ${thanName} (${thanBranch}) để mọi bước điều chỉnh sau tuổi 30 đi đúng mạch ${thanSphere}.`,
    );
  } else if (timing?.daiHanPalaceName && targetYear) {
    const dhName = timing.daiHanPalaceName;
    const dhTermBullet = isBacPhai ? 'Đại Vận' : 'Đại Hạn';
    const dhSphereShort = getPalaceSpherePhrase(dhName, id, true);
    const baziDvTag = spine.activeBaziDaiVan?.labelVi ? ` song hành Đại Vận Bát Tự ${spine.activeBaziDaiVan.labelVi}` : '';
    const timingBullet = (() => {
      switch (id) {
        case 'ban-than':
          return spine.lifeStage === 'mature'
            ? `Điều chỉnh lịch sống năm ${targetYear} hài hòa với nhịp ${dhTermBullet} cung ${dhName}, đặt sự thanh thản và độ bền tinh thần lên trên áp lực thành tích.`
            : `Cân chỉnh mục tiêu rèn luyện năm ${targetYear} khớp với chủ đề ${dhTermBullet} cung ${dhName}, giữ vững trục bản thân trước biến động xung quanh.`;
        case 'nghe':
          if (spine.lifeStage === 'mature') {
            return `Ưu tiên vị trí cố vấn, chuẩn hóa di sản nghề nghiệp và chuyển giao cho lớp kế cận trong năm ${targetYear} trên nền ${dhTermBullet} cung ${dhName}.`;
          }
          if (spine.lifeStage === 'youth') {
            return `Tận dụng năm ${targetYear} trên nền ${dhTermBullet} cung ${dhName} để tích lũy trải nghiệm thực chiến và tìm người thầy dẫn đường đúng chuyên môn.`;
          }
          return buildCareerTimingByStarArchetype(primary, dhName, dhSphereShort, targetYear, silo);
        case 'tai-dien':
          if (spine.lifeStage === 'mature') {
            return `Giữ cơ cấu tài sản gọn và minh bạch trong năm ${targetYear} theo khung ${dhTermBullet} cung ${dhName}, ưu tiên an toàn vốn hơn sinh lời nóng.`;
          }
          if (spine.lifeStage === 'youth') {
            return `Ưu tiên tích lũy kỹ năng sinh thu nhập và giữ kỷ luật chi tiêu đều tay trong năm ${targetYear} thuộc ${dhTermBullet} cung ${dhName}.`;
          }
          return primary && primary.branchIndex % 2 === 0
            ? `Lập ngân sách tách riêng phần tích sản lõi với chi phí phát sinh cho chặng ${dhTermBullet} cung ${dhName} trong năm ${targetYear}.`
            : `Bám sát giới hạn tiền mặt xoay vòng trong năm ${targetYear} dưới nền ${dhTermBullet} cung ${dhName}, tránh dàn trải vốn sang thương vụ thiếu chắc chắn.`;
        case 'tinh-cam':
          if (spine.lifeStage === 'youth') {
            return `Tập trung xây nền nếp tự chủ và cách ứng xử chín chắn trong chuyện tình cảm suốt năm ${targetYear} dưới nền ${dhTermBullet} cung ${dhName}.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Dành khoảng thời gian chất lượng cho gia đạo trong năm ${targetYear} trên nhịp ${dhTermBullet} cung ${dhName}, lấy sự lắng nghe làm điểm giữ hòa khí.`;
          }
          return dhName === 'Phu Thê'
            ? `Đặt các cam kết gia đạo lên ưu tiên hàng đầu trong năm ${targetYear} và giữ lịch trò chuyện định kỳ vì ${dhTermBullet} đi thẳng qua cung Phu Thê.`
            : `Chủ động giữ khoảng thời gian trọn vẹn cho đời sống tình cảm trong năm ${targetYear} để không bị loãng nhịp khi ${dhTermBullet} hướng sang cung ${dhName}.`;
        case 'theo-nam':
          if (spine.lifeStage === 'youth') {
            return `Lấy năm ${targetYear} làm bước dựng nền theo chủ đề ${dhTermBullet} cung ${dhName}${baziDvTag}, rèn kỹ năng lõi trước chặng chuyển hạn kế tiếp.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Đi theo nhịp khoan thai của ${dhTermBullet} cung ${dhName}${baziDvTag} trong năm ${targetYear}, ưu tiên hoàn tất việc trọng yếu và giữ sự an ổn.`;
          }
          return dhName === 'Phu Thê'
            ? `Chốt gọn các quyết định gắn kết – cộng tác lõi trước khi mở việc phụ trong năm ${targetYear} theo nhịp ${dhTermBullet} cung ${dhName}${baziDvTag}.`
            : `Đặt ưu tiên năm ${targetYear} theo đúng trục ${dhTermBullet} cung ${dhName} (${dhSphereShort})${baziDvTag}, giải quyết dứt điểm từng mốc then chốt.`;
      }
    })();
    bullets.push(timingBullet);
  } else if (baziBlock && baziBlock.practicalShiftVi) {
    bullets.push(trimClauseToWordBudget(baziBlock.practicalShiftVi, 26));
  }

  // Deduplicate semantically overlapping guidance bullets deterministically
  const dedupedBullets: string[] = [];
  for (const rawBullet of bullets) {
    const cleanBullet = ensureSentence(rawBullet);
    if (!cleanBullet) continue;
    if (!dedupedBullets.some((existing) => areAdviceItemsSemanticallyDuplicate(existing, cleanBullet))) {
      dedupedBullets.push(cleanBullet);
    }
  }

  // Dynamic, chart-bound fallback synthesis if < 3 bullets (ZERO static cross-chart clones across Charts 1–4!)
  if (dedupedBullets.length < 3) {
    const starAnchor = primary
      ? !primary.voChinhDieu && primary.majorStars.length > 0
        ? primary.majorStars.map((s) => s.name).join(' – ')
        : primary.borrowedMajorStars.length > 0
          ? `thế mượn chiếu ${primary.borrowedMajorStars.map((s) => s.name).join(' – ')}`
          : `thế Vô Chính Diệu`
      : 'bố cục bản cung';
    const placeTag = primary ? `${primary.palaceName} (${primary.branchVi})` : 'trục cung chủ';
    const secondaryPalace = palaces[1];
    const secondaryTag = secondaryPalace
      ? `${secondaryPalace.palaceName} (${secondaryPalace.branchVi})`
      : spine.thanPalace
        ? `${spine.thanPalace.palaceName} (${spine.thanPalace.branchVi})`
        : 'cung liên đới';
    const ageVal = spine.nominalAge;
    const agePhrase =
      typeof ageVal === 'number'
        ? ageVal < 23
          ? `ở tuổi ${ageVal} đang dựng nền`
          : ageVal <= 30
            ? `ở ngưỡng ${ageVal} tuổi kiến tạo`
            : ageVal <= 44
              ? `ở chặng ${ageVal} tuổi khẳng định trụ cột`
              : ageVal <= 59
                ? `ở độ ${ageVal} tuổi củng cố căn cơ`
                : `ở tuổi ${ageVal} hậu vận an hòa`
        : spine.lifeStage === 'youth'
          ? 'trong giai đoạn tạo nền sớm'
          : spine.lifeStage === 'mature'
            ? 'trong nhịp hậu vận khoan thai'
            : 'trong chặng trung vận';
    const baziDvPhrase = spine.activeBaziDaiVan?.labelVi
      ? ` dưới nền Đại Vận Bát Tự ${spine.activeBaziDaiVan.labelVi}`
      : timing?.daiHanPalaceName
        ? ` theo khung ${isBacPhai ? 'Đại Vận' : 'Đại Hạn'} cung ${timing.daiHanPalaceName}`
        : '';
    const lnTag = spine.activeLuuNienPalace
      ? `cung ${spine.activeLuuNienPalace.palaceName} (${spine.activeLuuNienPalace.branchVi})`
      : `năm ${targetYear ?? 'đang xét'}`;

    const dynamicCandidates: Readonly<Record<CoreChapterDomain, readonly string[]>> = {
      'ban-than': [
        `Đặt nhịp ${starAnchor} tại ${placeTag} đối chiếu cùng ${secondaryTag} ${agePhrase} để giữ thế cương–nhu điều tiết và vững bản sắc dài lâu.`,
        `Nương theo chất sao ${starAnchor} tại ${placeTag}${baziDvPhrase}, chọn lọc thói quen cốt lõi giúp bồi đắp nội lực thay vì chạy theo ngoại cảnh.`,
      ],
      nghe: [
        `Lấy chất sao ${starAnchor} tại ${placeTag} làm thước đo chọn việc ${agePhrase}${baziDvPhrase}, giữ mạch chuyên môn sâu và tránh dàn trải nguồn lực.`,
        `Định kỳ soi chiếu đường nghề tại ${placeTag} với ${secondaryTag} để uy tín trưởng thành từ thực lực bền gốc.`,
      ],
      'tai-dien': [
        `Phối hợp nhịp dòng tiền của ${starAnchor} tại ${placeTag} cùng nền ${secondaryTag} ${agePhrase}, giữ vững gốc tích sản và thanh khoản trước mọi cam kết lớn.`,
        `Dưới thế ${starAnchor} tại ${placeTag}${baziDvPhrase}, giữ tách bạch phần tích lũy bền gốc với khoản xoay vòng ngắn hạn để chủ động trước biến động.`,
      ],
      'tinh-cam': [
        `Nương theo khí chất ${starAnchor} tại ${placeTag} ${agePhrase}, giữ đối thoại ôn hòa và giải tỏa khác biệt ngay khi mới chớm để bền mạch gia đạo.`,
        `Phối chiếu nhịp ${placeTag} với nền ${secondaryTag}${baziDvPhrase}, dành khoảng thời gian trọn vẹn để nuôi dưỡng sự thấu hiểu dài lâu.`,
      ],
      'theo-nam': [
        `Trên trục ${placeTag} giao hòa cùng Lưu Niên tại ${lnTag} ${agePhrase}, ưu tiên tiến thoái hợp thời và hoàn tất dứt điểm việc trọng tâm của năm ${targetYear ?? 'đang xét'}.`,
        `Kết hợp sắc thái ${starAnchor} tại ${placeTag}${baziDvPhrase} với nhịp chuyển tại ${lnTag}, chừa khoảng đệm chủ động trước các mốc giao mùa trong năm ${targetYear ?? 'đang xét'}.`,
      ],
    };

    for (const candidate of dynamicCandidates[id]) {
      if (dedupedBullets.length >= 3) break;
      if (!dedupedBullets.some((existing) => areAdviceItemsSemanticallyDuplicate(existing, candidate))) {
        dedupedBullets.push(ensureSentence(candidate));
      }
    }
  }

  return {
    practicalImplicationVi,
    guidanceBulletsVi: dedupedBullets.slice(0, 3),
    ...(groundingSentenceVi ? { groundingSentenceVi } : {}),
  };
}

// ---------------------------------------------------------------------------
// Public Composer API — Core 5 Chapters
// ---------------------------------------------------------------------------

export interface SiloMatchedRuleInput {
  readonly ruleId: string;
  readonly silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  readonly domain: string;
  readonly polarity: 'CAT' | 'HUNG' | 'TRUNG';
  readonly stratum: number;
  readonly palace: string;
  readonly section: string;
  readonly term: string;
  readonly claimVi: string;
  readonly actionableAdviceVi?: string | undefined;
  readonly classicalSourceVi: string;
  readonly placementVi: string;
  readonly flipConditionVi: string;
}

export interface BacPhaiLaiNhanDungTargetInput {
  readonly transform: string;
  readonly starName: string;
  readonly targetBranchIndex: number;
  readonly targetBranchVi: string;
  readonly targetPalaceName: string;
  readonly targetPalaceGroup: 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG' | string;
  readonly oppositeBranchIndex: number;
  readonly oppositePalaceName: string;
  readonly isSelfTransform: boolean;
  readonly isXungMenh: boolean;
  readonly isXungDoiCung: boolean;
  readonly isNhapKho: boolean;
}

export interface BacPhaiLaiNhanTheDungInput {
  readonly thePalaceName: string;
  readonly thePalaceGroup: 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG' | string;
  readonly theRoleVi: string;
  readonly dungTargets: readonly BacPhaiLaiNhanDungTargetInput[];
  readonly noiCungFlightCount: number;
  readonly ngoaiCungFlightCount: number;
  readonly summaryVi: string;
}

export interface BacPhaiLaiNhanInput {
  readonly primaryBranchIndex: number;
  readonly primaryBranchVi: string;
  readonly primaryPalaceName: string;
  readonly stemVi?: string | undefined;
  readonly palaceGroup: string;
  readonly noiCungFlightCount: number;
  readonly ngoaiCungFlightCount: number;
  readonly isTuHoaOnLaiNhan: boolean;
  readonly theDung?: BacPhaiLaiNhanTheDungInput | undefined;
}

export interface BacPhaiPhiTinhFlightInput {
  readonly fromBranchIndex: number;
  readonly fromPalaceName: string;
  readonly fromStemVi?: string | undefined;
  readonly transform: string;
  readonly starName: string;
  readonly targetBranchIndex: number;
  readonly targetBranchVi: string;
  readonly targetPalaceName: string;
  readonly oppositePalaceName?: string | undefined;
  readonly isSelfTransform: boolean;
  readonly isXungMenh?: boolean | undefined;
  readonly isXungDoiCung?: boolean | undefined;
  readonly isNhapKho?: boolean | undefined;
  readonly isKhoLeaking?: boolean | undefined;
}

export interface BacPhaiPhiCungPalaceEntryInput {
  readonly fromBranchIndex: number;
  readonly fromBranchVi: string;
  readonly fromPalaceName: string;
  readonly fromStemVi?: string | undefined;
  readonly flights: readonly BacPhaiPhiTinhFlightInput[];
}

export interface BacPhaiDaiHanSihuaContextInput {
  readonly palaceBranchIndex?: number | undefined;
  readonly palaceBranchVi?: string | undefined;
  readonly palaceName?: string | undefined;
  readonly stemVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly transforms: readonly ReadingSihuaTransformInput[];
}

export interface BacPhaiTuHoaItemInput {
  readonly transform: string;
  readonly starName?: string | undefined;
  readonly kind?: string | undefined;
  readonly targetBranchIndex?: number | undefined;
  readonly targetBranchVi?: string | undefined;
  readonly targetPalaceName?: string | undefined;
  readonly sourceBranchIndex?: number | undefined;
  readonly sourceBranchVi?: string | undefined;
  readonly sourcePalaceName?: string | undefined;
}

export interface BacPhaiPalaceTuHoaEntryInput {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly stemVi?: string | undefined;
  readonly selfTransforms: readonly BacPhaiTuHoaItemInput[];
  readonly centripetalTransforms: readonly BacPhaiTuHoaItemInput[];
  readonly oppositeOutwardTransforms: readonly BacPhaiTuHoaItemInput[];
  readonly hasSongTuHoa: boolean;
  readonly songTuHoaKind: string;
  readonly tuHoaClass?: string | undefined;
}

export interface BacPhaiSelfTransformInput {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly kind: 'ly_tam' | 'huong_tam' | 'doi_cung_ly_tam';
  readonly transform: string;
  readonly starName?: string | undefined;
  readonly sourcePalaceName?: string | undefined;
}

export interface BacPhaiContextInput {
  readonly laiNhanCung?: BacPhaiLaiNhanInput | undefined;
  readonly outboundFlights?: readonly BacPhaiPhiTinhFlightInput[] | undefined;
  readonly phiCungMatrix?: readonly BacPhaiPhiCungPalaceEntryInput[] | undefined;
  readonly selfTransforms?: readonly BacPhaiSelfTransformInput[] | undefined;
  readonly tuHoaByBranch?: readonly BacPhaiPalaceTuHoaEntryInput[] | undefined;
  readonly daiHanSihua?: BacPhaiDaiHanSihuaContextInput | undefined;
  readonly luuNienSihua?: readonly ReadingSihuaTransformInput[] | undefined;
  readonly banMenhSihua?: readonly ReadingSihuaTransformInput[] | undefined;
}

export interface BacPhaiDiepHoaHit {
  readonly transform: 'Hóa Lộc' | 'Hóa Kỵ';
  readonly kind: 'same_palace' | 'axis_xung';
  readonly branchIndex: number;
  readonly palaceName: string;
  readonly branchVi: string;
  readonly oppositePalaceName?: string | undefined;
  readonly oppositeBranchVi?: string | undefined;
  readonly layers: readonly ('Sinh Niên' | 'Đại Vận' | 'Lưu Niên')[];
  readonly starNames: readonly string[];
  readonly summaryVi: string;
}

export interface BacPhaiKyLoopHit {
  readonly kind: 'phan_cung_ky' | 'hoi_dau_ky';
  readonly fromBranchIndex: number;
  readonly fromPalaceName: string;
  readonly viaBranchIndex: number;
  readonly viaPalaceName: string;
  readonly targetBranchIndex: number;
  readonly targetPalaceName: string;
  readonly firstStarName: string;
  readonly secondStarName: string;
  readonly summaryVi: string;
}

export interface BacPhaiChuyenKyChain {
  readonly fromBranchIndex: number;
  readonly fromPalaceName: string;
  readonly viaBranchIndex: number;
  readonly viaPalaceName: string;
  readonly toBranchIndex: number;
  readonly toPalaceName: string;
  readonly toBranchVi: string;
  readonly oppositePalaceName?: string | undefined;
  readonly oppositeBranchVi?: string | undefined;
  readonly firstStarName: string;
  readonly secondStarName: string;
  readonly summaryVi: string;
}

export interface BacPhaiTuHoaPhaTuHit {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly kind: 'tu_hoa_pha_loc' | 'tu_hoa_xuat_ky' | 'tu_hoa_tu_huong_tam' | 'song_tu_hoa';
  readonly hasSongTuHoa: boolean;
  readonly songTuHoaKind: string;
  readonly starNames: readonly string[];
  readonly summaryVi: string;
}

export interface BacPhaiTheDungSummary {
  readonly thePalaceName: string;
  readonly theBranchVi: string;
  readonly isNoiCung: boolean;
  readonly noiCungFlightCount: number;
  readonly ngoaiCungFlightCount: number;
  readonly locTargetSummary?: string | undefined;
  readonly kyTargetSummary?: string | undefined;
  readonly summaryVi: string;
}

export interface BacPhaiLienHoanAnalysis {
  readonly diepLocHits: readonly BacPhaiDiepHoaHit[];
  readonly diepKyHits: readonly BacPhaiDiepHoaHit[];
  readonly kyLoopHits: readonly BacPhaiKyLoopHit[];
  readonly chuyenKyByBranch: Readonly<Record<number, BacPhaiChuyenKyChain>>;
  readonly tuHoaPhaTuByBranch: Readonly<Record<number, readonly BacPhaiTuHoaPhaTuHit[]>>;
  readonly theDung?: BacPhaiTheDungSummary | undefined;
}

const BAC_PHAI_CORE_18_CLEAN_SET = new Set<string>([
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân', 'Văn Xương', 'Văn Khúc', 'Tả Phù', 'Tả Phụ', 'Hữu Bật',
]);

function normalizeBacPhaiStarForDisplay(rawStar: string | undefined): string {
  const s = (rawStar ?? '').trim();
  if (!s) return '';
  return BAC_PHAI_CORE_18_CLEAN_SET.has(s) ? s : '';
}

function resolveTransformPalaceAndStar(
  allPalaces: readonly TopicPalaceInput[],
  item: ReadingSihuaTransformInput,
): { branchIndex: number; palaceName: string; branchVi: string; starName: string } | undefined {
  let pal =
    item.branchIndex !== undefined ? findPalaceByBranch(allPalaces, item.branchIndex) : undefined;
  if (!pal && item.palaceName) {
    pal = allPalaces.find((p) => p.palaceName === item.palaceName);
  }
  if (!pal && item.starName) {
    pal = allPalaces.find(
      (p) =>
        p.majorStars.some((s) => starNameMatchesBacPhai(s.name, item.starName!)) ||
        p.minorStars.some((s) => starNameMatchesBacPhai(s.name, item.starName!)),
    );
  }
  if (!pal) return undefined;
  return {
    branchIndex: pal.branchIndex,
    palaceName: pal.palaceName,
    branchVi: pal.branchVi,
    starName: item.starName,
  };
}

export function analyzeBacPhaiLienHoan(
  allPalaces: readonly TopicPalaceInput[],
  bacPhaiContext: BacPhaiContextInput | undefined,
  timing?: ReadingTimingContextInput | undefined,
): BacPhaiLienHoanAnalysis {
  const empty: BacPhaiLienHoanAnalysis = {
    diepLocHits: [],
    diepKyHits: [],
    kyLoopHits: [],
    chuyenKyByBranch: {},
    tuHoaPhaTuByBranch: {},
  };
  if (allPalaces.length === 0 || !bacPhaiContext) return empty;

  type LayerTag = 'Sinh Niên' | 'Đại Vận' | 'Lưu Niên';
  const bmList = (timing?.banMenhSihua?.length ? timing.banMenhSihua : bacPhaiContext.banMenhSihua) ?? [];
  const dhList = (timing?.daiHanSihua?.length ? timing.daiHanSihua : bacPhaiContext.daiHanSihua?.transforms) ?? [];
  const lnList = (timing?.luuNienSihua?.length ? timing.luuNienSihua : bacPhaiContext.luuNienSihua) ?? [];

  const collectDiepHits = (transform: 'Hóa Lộc' | 'Hóa Kỵ'): BacPhaiDiepHoaHit[] => {
    const layered: {
      layer: LayerTag;
      branchIndex: number;
      palaceName: string;
      branchVi: string;
      starName: string;
    }[] = [];
    const pairs: readonly (readonly [LayerTag, readonly ReadingSihuaTransformInput[]])[] = [
      ['Sinh Niên', bmList],
      ['Đại Vận', dhList],
      ['Lưu Niên', lnList],
    ];
    for (const [layer, list] of pairs) {
      const hit = list.find((t) => t.transformVi === transform);
      if (!hit) continue;
      const resolved = resolveTransformPalaceAndStar(allPalaces, hit);
      if (resolved) layered.push({ layer, ...resolved });
    }
    if (layered.length < 2) return [];

    const out: BacPhaiDiepHoaHit[] = [];
    const byBranch = new Map<number, typeof layered>();
    for (const entry of layered) {
      const bucket = byBranch.get(entry.branchIndex) ?? [];
      bucket.push(entry);
      byBranch.set(entry.branchIndex, bucket);
    }

    const coveredLayers = new Set<LayerTag>();
    for (const [bIdx, bucket] of byBranch.entries()) {
      if (bucket.length < 2) continue;
      const pal = bucket[0]!;
      const opp = findPalaceByBranch(allPalaces, getXungChieuIndex(bIdx));
      const layers = bucket.map((x) => x.layer);
      for (const l of layers) coveredLayers.add(l);
      const stars = [...new Set(bucket.map((x) => x.starName).filter(Boolean))];
      const summaryVi =
        transform === 'Hóa Lộc'
          ? `${layers.join(' + ')} cùng tụ Hóa Lộc (${stars.join('/')}) tại cung ${pal.palaceName} (${pal.branchVi}), tạo thế ${layers.length >= 3 ? 'Tam Trùng Lộc' : 'Điệp Lộc'} mở lực hanh thông rõ rệt`
          : pal.palaceName === 'Tật Ách'
            ? `${layers.join(' + ')} cùng dồn Hóa Kỵ (${stars.join('/')}) vào cung Tật Ách (${pal.branchVi})${opp ? ` xung ${opp.palaceName} (${opp.branchVi})` : ''}, tạo thế ${layers.length >= 3 ? 'Tam Trùng Kỵ' : 'Điệp Kỵ'} nhắc giữ nhịp sinh hoạt điều độ`
            : `${layers.join(' + ')} cùng dồn Hóa Kỵ (${stars.join('/')}) tại cung ${pal.palaceName} (${pal.branchVi})${opp ? ` xung trực diện ${opp.palaceName} (${opp.branchVi})` : ''}, tạo thế ${layers.length >= 3 ? 'Tam Trùng Kỵ' : 'Điệp Kỵ'} cần rà soát kỹ ràng buộc`;
      out.push({
        transform,
        kind: 'same_palace',
        branchIndex: bIdx,
        palaceName: pal.palaceName,
        branchVi: pal.branchVi,
        oppositePalaceName: opp?.palaceName,
        oppositeBranchVi: opp?.branchVi,
        layers,
        starNames: stars,
        summaryVi,
      });
    }

    const seenAxis = new Set<number>();
    for (const entry of layered) {
      const oppIdx = getXungChieuIndex(entry.branchIndex);
      const axisKey = Math.min(entry.branchIndex, oppIdx);
      if (seenAxis.has(axisKey)) continue;
      const oppEntries = byBranch.get(oppIdx);
      if (!oppEntries || oppEntries.length === 0) continue;
      seenAxis.add(axisKey);
      const axisBucket = [...(byBranch.get(entry.branchIndex) ?? []), ...oppEntries];
      const layers = axisBucket.map((x) => x.layer);
      if (layers.every((l) => coveredLayers.has(l))) continue;
      const oppPal = oppEntries[0]!;
      const stars = [...new Set(axisBucket.map((x) => x.starName).filter(Boolean))];
      out.push({
        transform,
        kind: 'axis_xung',
        branchIndex: entry.branchIndex,
        palaceName: entry.palaceName,
        branchVi: entry.branchVi,
        oppositePalaceName: oppPal.palaceName,
        oppositeBranchVi: oppPal.branchVi,
        layers,
        starNames: stars,
        summaryVi: `${layers.join(' + ')} đồng trục ${entry.palaceName} (${entry.branchVi}) – ${oppPal.palaceName} (${oppPal.branchVi}) cùng kích ${transform} (${stars.join('/')}), tạo lực đối ứng hai chiều trên trục`,
      });
    }

    return out;
  };

  const diepLocHits = collectDiepHits('Hóa Lộc');
  const diepKyHits = collectDiepHits('Hóa Kỵ');

  // 2. Gather 12-palace Hóa Kỵ flights for Phản Cung Kỵ, Hồi Đầu Kỵ, and Chuyển Kỵ (A -> B -> C)
  const kyFlightByFrom = new Map<number, BacPhaiPhiTinhFlightInput>();
  for (const row of bacPhaiContext.phiCungMatrix ?? []) {
    const ky = row.flights.find((f) => f.transform === 'Hóa Kỵ' && !f.isSelfTransform);
    if (ky) kyFlightByFrom.set(row.fromBranchIndex, ky);
  }
  for (const f of bacPhaiContext.outboundFlights ?? []) {
    if (f.transform === 'Hóa Kỵ' && !f.isSelfTransform && !kyFlightByFrom.has(f.fromBranchIndex)) {
      kyFlightByFrom.set(f.fromBranchIndex, f);
    }
  }

  const kyLoopHits: BacPhaiKyLoopHit[] = [];
  const chuyenKyByBranch: Record<number, BacPhaiChuyenKyChain> = {};
  const seenLoopKeys = new Set<string>();

  for (const [aBranch, f1] of kyFlightByFrom.entries()) {
    const f2 = kyFlightByFrom.get(f1.targetBranchIndex);
    if (!f2 || f2.targetBranchIndex === f1.targetBranchIndex) continue;
    const oppA = getXungChieuIndex(aBranch);
    const oppC = findPalaceByBranch(allPalaces, getXungChieuIndex(f2.targetBranchIndex));

    if (f2.targetBranchIndex === aBranch) {
      const pairKey = `phan:${Math.min(aBranch, f1.targetBranchIndex)}:${Math.max(aBranch, f1.targetBranchIndex)}`;
      if (!seenLoopKeys.has(pairKey)) {
        seenLoopKeys.add(pairKey);
        kyLoopHits.push({
          kind: 'phan_cung_ky',
          fromBranchIndex: aBranch,
          fromPalaceName: f1.fromPalaceName,
          viaBranchIndex: f1.targetBranchIndex,
          viaPalaceName: f1.targetPalaceName,
          targetBranchIndex: f2.targetBranchIndex,
          targetPalaceName: f2.targetPalaceName,
          firstStarName: f1.starName,
          secondStarName: f2.starName,
          summaryVi: `Cung ${f1.fromPalaceName} phi ${f1.starName} Hóa Kỵ sang ${f1.targetPalaceName}, rồi ${f1.targetPalaceName} phi ${f2.starName} Hóa Kỵ quay về ${f1.fromPalaceName} tạo thế Phản Cung Kỵ`,
        });
      }
    } else if (f2.targetBranchIndex === oppA) {
      const key = `hoi:${aBranch}:${f1.targetBranchIndex}:${f2.targetBranchIndex}`;
      if (!seenLoopKeys.has(key)) {
        seenLoopKeys.add(key);
        kyLoopHits.push({
          kind: 'hoi_dau_ky',
          fromBranchIndex: aBranch,
          fromPalaceName: f1.fromPalaceName,
          viaBranchIndex: f1.targetBranchIndex,
          viaPalaceName: f1.targetPalaceName,
          targetBranchIndex: f2.targetBranchIndex,
          targetPalaceName: f2.targetPalaceName,
          firstStarName: f1.starName,
          secondStarName: f2.starName,
          summaryVi: `Cung ${f1.fromPalaceName} phi ${f1.starName} Hóa Kỵ sang ${f1.targetPalaceName}, từ đó ${f1.targetPalaceName} phi ${f2.starName} Hóa Kỵ nhập ${f2.targetPalaceName} (${f2.targetBranchVi}) xung thẳng về ${f1.fromPalaceName} tạo thế Hồi Đầu Kỵ`,
        });
      }
    }

    const chuyenSummary =
      f2.targetPalaceName === 'Tật Ách'
        ? `Mạch Chuyển Kỵ từ ${f1.fromPalaceName} phi ${f1.starName} Hóa Kỵ sang ${f1.targetPalaceName} rồi chuyển ${f2.starName} Hóa Kỵ vào Tật Ách (${f2.targetBranchVi})${oppC ? `, đối chiếu ${oppC.palaceName} (${oppC.branchVi})` : ''}, nhắc giữ nếp nghỉ ngơi cân bằng`
        : `Mạch Chuyển Kỵ từ ${f1.fromPalaceName} phi ${f1.starName} Hóa Kỵ sang ${f1.targetPalaceName}, kế tiếp chuyển ${f2.starName} Hóa Kỵ tụ tại ${f2.targetPalaceName} (${f2.targetBranchVi})${oppC ? `, xung ${oppC.palaceName} (${oppC.branchVi})` : ''}`;

    chuyenKyByBranch[aBranch] = {
      fromBranchIndex: aBranch,
      fromPalaceName: f1.fromPalaceName,
      viaBranchIndex: f1.targetBranchIndex,
      viaPalaceName: f1.targetPalaceName,
      toBranchIndex: f2.targetBranchIndex,
      toPalaceName: f2.targetPalaceName,
      toBranchVi: f2.targetBranchVi,
      oppositePalaceName: oppC?.palaceName,
      oppositeBranchVi: oppC?.branchVi,
      firstStarName: f1.starName,
      secondStarName: f2.starName,
      summaryVi: chuyenSummary,
    };
  }

  // 3. Tự Hóa Phá/Tụ vs Tứ Hóa Sinh Niên
  const bmLocBranches = new Set<number>();
  const bmKyBranches = new Set<number>();
  for (const t of bmList) {
    const resolved = resolveTransformPalaceAndStar(allPalaces, t);
    if (!resolved) continue;
    if (t.transformVi === 'Hóa Lộc') bmLocBranches.add(resolved.branchIndex);
    if (t.transformVi === 'Hóa Kỵ') bmKyBranches.add(resolved.branchIndex);
  }

  const tuHoaPhaTuByBranch: Record<number, readonly BacPhaiTuHoaPhaTuHit[]> = {};
  const addPhaTuHit = (bIdx: number, hit: BacPhaiTuHoaPhaTuHit) => {
    const list = tuHoaPhaTuByBranch[bIdx] ? [...tuHoaPhaTuByBranch[bIdx]!] : [];
    list.push(hit);
    tuHoaPhaTuByBranch[bIdx] = list;
  };

  if (bacPhaiContext.tuHoaByBranch && bacPhaiContext.tuHoaByBranch.length > 0) {
    for (const entry of bacPhaiContext.tuHoaByBranch) {
      const lyLoc = entry.selfTransforms.find((s) => /Lộc/i.test(s.transform));
      const lyKy = entry.selfTransforms.find((s) => /Kỵ/i.test(s.transform));
      const htFirst = entry.centripetalTransforms[0];

      if (bmLocBranches.has(entry.branchIndex) && (lyLoc || lyKy)) {
        const trigger = lyLoc ?? lyKy!;
        const star = normalizeBacPhaiStarForDisplay(trigger.starName);
        const hoaShort = trigger.transform.replace(/^Hóa\s+/i, '').trim() || 'Lộc';
        addPhaTuHit(entry.branchIndex, {
          branchIndex: entry.branchIndex,
          branchVi: entry.branchVi,
          palaceName: entry.palaceName,
          kind: 'tu_hoa_pha_loc',
          hasSongTuHoa: entry.hasSongTuHoa,
          songTuHoaKind: entry.songTuHoaKind,
          starNames: star ? [star] : [],
          summaryVi: `Cung ${entry.palaceName} (${entry.branchVi}) có Hóa Lộc Sinh Niên gặp ${star ? `${star} ` : ''}Ly Tâm Tự Hóa ${hoaShort} (Tự Hóa Phá Lộc), dễ tán nhịp giữ lộc nếu thiếu khuôn khổ kiểm soát`,
        });
      } else if (lyKy) {
        const star = normalizeBacPhaiStarForDisplay(lyKy.starName);
        addPhaTuHit(entry.branchIndex, {
          branchIndex: entry.branchIndex,
          branchVi: entry.branchVi,
          palaceName: entry.palaceName,
          kind: 'tu_hoa_xuat_ky',
          hasSongTuHoa: entry.hasSongTuHoa,
          songTuHoaKind: entry.songTuHoaKind,
          starNames: star ? [star] : [],
          summaryVi: `Cung ${entry.palaceName} (${entry.branchVi}) mang ${star ? `${star} ` : ''}Ly Tâm Tự Hóa Kỵ (Tự Hóa Xuất Kỵ)${bmKyBranches.has(entry.branchIndex) ? ' cộng hưởng Hóa Kỵ Sinh Niên' : ''}, cần chủ động xả vướng mắc đúng kênh`,
        });
      }

      if (htFirst) {
        const star = normalizeBacPhaiStarForDisplay(htFirst.starName);
        const hoaShort = htFirst.transform.replace(/^Hóa\s+/i, '').trim();
        const oppPal = findPalaceByBranch(allPalaces, getXungChieuIndex(entry.branchIndex));
        const oppStem = oppPal ? derivePalaceStemVi(oppPal.branchIndex, bacPhaiContext) : undefined;
        const oppLabel = oppPal?.palaceName ?? htFirst.sourcePalaceName ?? 'đối cung';
        const oppCanChi = oppPal ? ` (${oppStem ? `${oppStem} ${oppPal.branchVi}` : oppPal.branchVi})` : '';
        addPhaTuHit(entry.branchIndex, {
          branchIndex: entry.branchIndex,
          branchVi: entry.branchVi,
          palaceName: entry.palaceName,
          kind: 'tu_hoa_tu_huong_tam',
          hasSongTuHoa: entry.hasSongTuHoa,
          songTuHoaKind: entry.songTuHoaKind,
          starNames: star ? [star] : [],
          summaryVi: `Cung ${entry.palaceName} (${entry.branchVi}) có ${star ? `${star} ` : ''}Hướng Tâm Tự Hóa ${hoaShort} — từ đối cung ${oppLabel}${oppCanChi} phi Hóa ${hoaShort} nhập ${entry.palaceName} (Tự Hóa Tụ)`,
        });
      }

      if (entry.hasSongTuHoa) {
        const allStars = [...entry.selfTransforms, ...entry.centripetalTransforms]
          .map((x) => normalizeBacPhaiStarForDisplay(x.starName))
          .filter(Boolean);
        addPhaTuHit(entry.branchIndex, {
          branchIndex: entry.branchIndex,
          branchVi: entry.branchVi,
          palaceName: entry.palaceName,
          kind: 'song_tu_hoa',
          hasSongTuHoa: true,
          songTuHoaKind: entry.songTuHoaKind,
          starNames: [...new Set(allStars)],
          summaryVi: `Cung ${entry.palaceName} (${entry.branchVi}) hội cách Song Tự Hóa${entry.songTuHoaKind ? ` (${entry.songTuHoaKind})` : ''}, làm nhịp chuyển pha tại cung bật nhanh hơn bình thường`,
        });
      }
    }
  } else {
    for (const st of bacPhaiContext.selfTransforms ?? []) {
      const star = normalizeBacPhaiStarForDisplay(st.starName);
      const hoaShort = st.transform.replace(/^Hóa\s+/i, '').trim();
      if (st.kind === 'ly_tam' && bmLocBranches.has(st.branchIndex) && (/Lộc/i.test(st.transform) || /Kỵ/i.test(st.transform))) {
        addPhaTuHit(st.branchIndex, {
          branchIndex: st.branchIndex,
          branchVi: st.branchVi,
          palaceName: st.palaceName,
          kind: 'tu_hoa_pha_loc',
          hasSongTuHoa: false,
          songTuHoaKind: '',
          starNames: star ? [star] : [],
          summaryVi: `Cung ${st.palaceName} (${st.branchVi}) có Hóa Lộc Sinh Niên gặp ${star ? `${star} ` : ''}Ly Tâm Tự Hóa ${hoaShort} (Tự Hóa Phá Lộc)`,
        });
      } else if (st.kind === 'ly_tam' && /Kỵ/i.test(st.transform)) {
        addPhaTuHit(st.branchIndex, {
          branchIndex: st.branchIndex,
          branchVi: st.branchVi,
          palaceName: st.palaceName,
          kind: 'tu_hoa_xuat_ky',
          hasSongTuHoa: false,
          songTuHoaKind: '',
          starNames: star ? [star] : [],
          summaryVi: `Cung ${st.palaceName} (${st.branchVi}) mang ${star ? `${star} ` : ''}Ly Tâm Tự Hóa Kỵ (Tự Hóa Xuất Kỵ)`,
        });
      }
    }
  }

  // 4. Thể–Dụng Lai Nhân Cung (respecting Lục Nội vs Lục Ngoại strictly)
  let theDung: BacPhaiTheDungSummary | undefined;
  const ln = bacPhaiContext.laiNhanCung;
  if (ln) {
    const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
    const rawTd = ln.theDung;
    const noiCount = rawTd?.noiCungFlightCount ?? ln.noiCungFlightCount;
    const ngoaiCount = rawTd?.ngoaiCungFlightCount ?? ln.ngoaiCungFlightCount;
    const locTgt = rawTd?.dungTargets.find((d) => d.transform === 'Hóa Lộc');
    const kyTgt = rawTd?.dungTargets.find((d) => d.transform === 'Hóa Kỵ');
    const locSummary = locTgt
      ? `${locTgt.starName} Hóa Lộc nhập ${locTgt.targetPalaceName} (${locTgt.targetBranchVi})`
      : undefined;
    const kySummary = kyTgt
      ? `${kyTgt.starName} Hóa Kỵ nhập ${kyTgt.targetPalaceName} (${kyTgt.targetBranchVi})`
      : undefined;
    const targetPhrase = [
      locSummary ? `Dụng Lộc quy về ${locSummary}` : '',
      kySummary ? `Dụng Kỵ dừng ở ${kySummary}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    const distributionClause =
      noiCount >= 3 && ngoaiCount === 0
        ? 'toàn bộ Tứ Hóa Sinh Niên đều quy tụ về Lục Nội Cung (4/0), hình thành thế Thể–Dụng nội sinh tự chủ cao'
        : `phân bổ ${noiCount} Hóa nhập Lục Nội (Ngã Cung) và ${ngoaiCount} Hóa nhập Lục Ngoại (Tha Cung)`;
    const summaryVi = sanitizeConsumerProse(
      `Lai Nhân Cung đặt tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${isNoi ? 'Lục Nội Cung (Ngã Cung làm Thể)' : 'Lục Ngoại Cung (Tha Cung làm Thể)'}; ${distributionClause}${targetPhrase ? `, trong đó ${targetPhrase}` : ''}`,
    );
    theDung = {
      thePalaceName: ln.primaryPalaceName,
      theBranchVi: ln.primaryBranchVi,
      isNoiCung: isNoi,
      noiCungFlightCount: noiCount,
      ngoaiCungFlightCount: ngoaiCount,
      locTargetSummary: locSummary,
      kyTargetSummary: kySummary,
      summaryVi,
    };
  }

  return {
    diepLocHits,
    diepKyHits,
    kyLoopHits,
    chuyenKyByBranch,
    tuHoaPhaTuByBranch,
    ...(theDung ? { theDung } : {}),
  };
}

function mapSiloPolarityToDirection(
  polarity: 'CAT' | 'HUNG' | 'TRUNG',
): 'steady' | 'friction' | 'undetermined' {
  if (polarity === 'CAT') return 'steady';
  if (polarity === 'HUNG') return 'friction';
  return 'undetermined';
}

function aggregateSiloRulesDirection(
  rules: readonly SiloMatchedRuleInput[],
): 'steady' | 'friction' | 'undetermined' {
  let steady = 0;
  let friction = 0;
  for (const r of rules) {
    if (r.polarity === 'CAT') steady += 1;
    else if (r.polarity === 'HUNG') friction += 1;
  }
  if (steady > 0 && friction === 0) return 'steady';
  if (friction > 0 && steady === 0) return 'friction';
  if (steady >= friction + 2) return 'steady';
  if (friction >= steady + 2) return 'friction';
  return 'undetermined';
}

const HEAVENLY_STEMS_VI_ORDER: readonly string[] = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
];

function isDynamicTimingSiloRule(rule: SiloMatchedRuleInput): boolean {
  return (
    /^BP-PHI-(?:DH|LN)-/i.test(rule.ruleId) ||
    /đại\s*(?:vận|hạn)|lưu\s*niên|hạn\s*năm|năm\s*\d{4}/i.test(`${rule.section} ${rule.term}`)
  );
}

function extractTuHoaKeys(text: string): string[] {
  const keys: string[] = [];
  const re =
    /(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phụ|Tả Phù|Hữu Bật)\s+(Ly Tâm|Hướng Tâm)\s+Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ)/giu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    keys.push(`${m[1]!.toLowerCase()}|${m[2]!.toLowerCase()}|${m[3]!.toLowerCase()}`);
  }
  return keys;
}

function hasAlreadyEmittedTuHoa(text: string, ledger?: ClauseLedger): boolean {
  if (!ledger) return false;
  const keys = extractTuHoaKeys(text);
  return keys.length > 0 && keys.some((k) => ledger.emittedRuleIds.has(`tuhoa:${k}`));
}

function recordEmittedTuHoaKeys(text: string, ledger?: ClauseLedger): void {
  if (!ledger) return;
  for (const k of extractTuHoaKeys(text)) {
    ledger.emittedRuleIds.add(`tuhoa:${k}`);
  }
}

function deduplicateBacPhaiTuHoaAcrossSections(
  leadParagraphVi: string,
  sections: readonly ChapterSubSectionV2[],
): readonly ChapterSubSectionV2[] {
  const seenKeys = new Set<string>(extractTuHoaKeys(leadParagraphVi));
  return sections.map((sec) => {
    const sents = sec.bodyVi
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const kept: string[] = [];
    for (const s of sents) {
      const keys = extractTuHoaKeys(s);
      if (keys.length > 0 && keys.every((k) => seenKeys.has(k))) {
        continue;
      }
      for (const k of keys) seenKeys.add(k);
      kept.push(s);
    }
    return {
      ...sec,
      bodyVi: kept.join(' ').trim(),
    };
  });
}

function derivePalaceStemVi(
  branchIndex: number,
  bacPhaiContext?: BacPhaiContextInput,
  spine?: ChartNarrativeSpineV2,
): string | undefined {
  const fromFlight = (bacPhaiContext?.outboundFlights ?? []).find(
    (f) => f.fromBranchIndex === branchIndex && Boolean(f.fromStemVi),
  )?.fromStemVi;
  if (fromFlight) return fromFlight;
  if (
    bacPhaiContext?.laiNhanCung &&
    bacPhaiContext.laiNhanCung.primaryBranchIndex === branchIndex &&
    bacPhaiContext.laiNhanCung.stemVi
  ) {
    return bacPhaiContext.laiNhanCung.stemVi;
  }
  const yearStem = spine?.natalYearStemVi ?? bacPhaiContext?.laiNhanCung?.stemVi;
  if (!yearStem) return undefined;
  const yIdx = HEAVENLY_STEMS_VI_ORDER.indexOf(yearStem.trim());
  if (yIdx < 0) return undefined;
  const danStemIdx = ((yIdx % 5) * 2 + 2) % 10;
  const offsetFromDan = (branchIndex - 2 + 12) % 12;
  return HEAVENLY_STEMS_VI_ORDER[(danStemIdx + offsetFromDan) % 10];
}

function rewriteHuongTamDirectionVi(
  text: string,
  palaceName: string,
  allPalaces?: readonly TopicPalaceInput[],
  bacPhaiContext?: BacPhaiContextInput,
  spine?: ChartNarrativeSpineV2,
): string {
  if (!/Hướng Tâm Tự Hóa/i.test(text) || !/phi hóa nhập đối cung/i.test(text)) {
    return text;
  }
  const targetPalace = allPalaces?.find((p) => p.palaceName === palaceName);
  const oppPalace =
    targetPalace && allPalaces && allPalaces.length >= 12
      ? findPalaceByBranch(allPalaces, getXungChieuIndex(targetPalace.branchIndex))
      : undefined;
  const oppStem = oppPalace ? derivePalaceStemVi(oppPalace.branchIndex, bacPhaiContext, spine) : undefined;
  const oppCanChi = oppPalace
    ? oppStem
      ? `${oppStem} ${oppPalace.branchVi}`
      : oppPalace.branchVi
    : undefined;

  return text.replace(
    /Hướng Tâm Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ)\s*\(\s*phi hóa nhập đối cung\s+([^)]+)\)/giu,
    (_m, hoa: string, rawOpp: string) => {
      const oppLabel = oppPalace?.palaceName ?? rawOpp.trim();
      const canChiTag = oppCanChi ? ` (${oppCanChi})` : '';
      return `Hướng Tâm Tự Hóa ${hoa} — từ đối cung ${oppLabel}${canChiTag} phi Hóa ${hoa} nhập ${palaceName}`;
    },
  );
}

function describeDynamicAnnualActivationVi(
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
  spine: ChartNarrativeSpineV2,
  targetYear?: number,
  bacPhaiContext?: BacPhaiContextInput,
): string {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const y = targetYear ?? 'đang xét';
  const dhLabel = isBacPhai ? 'Đại Vận' : 'Đại Hạn';
  const dhStemTag = spine.daiHanStemVi ? ` (can ${spine.daiHanStemVi})` : '';
  const lnStemTag = spine.luuNienStemVi ? ` (can ${spine.luuNienStemVi})` : '';
  const dhBits = spine.daiHanSihua
    .slice(0, 4)
    .map((t) => `${t.starName} ${t.transformVi}${t.palaceName ? ` nhập ${t.palaceName}` : ''}`);
  const lnBits = spine.luuNienSihua
    .filter((t) => t.transformVi === 'Hóa Lộc' || t.transformVi === 'Hóa Kỵ' || t.transformVi === 'Hóa Khoa')
    .slice(0, 3)
    .map((t) => `${t.starName} ${t.transformVi}${t.palaceName ? ` nhập ${t.palaceName}` : ''}`);
  const parts: string[] = [];
  if (dhBits.length > 0) {
    parts.push(
      isBacPhai
        ? `Trục chuyển pha năm ${y} vận hành qua ${dhLabel}${dhStemTag} phi ${joinListVi(dhBits.slice(0, 2))}`
        : `Trong chu kỳ năm ${y}, ${dhLabel}${dhStemTag} kích hoạt trực tiếp ${joinListVi(dhBits.slice(0, 2))} trên bàn số Bản Mệnh`,
    );
  }
  if (lnBits.length > 0) {
    parts.push(
      isBacPhai
        ? `kết hợp Lưu Niên ${y}${lnStemTag} phi ${joinListVi(lnBits.slice(0, 2))} giao thoa cùng trục Bản Mệnh`
        : `song hành Lưu Niên ${y}${lnStemTag} kích hoạt ${joinListVi(lnBits.slice(0, 2))}`,
    );
  }
  if (parts.length === 0 && isBacPhai && bacPhaiContext?.laiNhanCung) {
    const ln = bacPhaiContext.laiNhanCung;
    return ensureSentence(
      `Vận trình năm ${y} đọc theo phép Bắc Phái Phi Tinh lấy trục Thể–Dụng từ Lai Nhân Cung (${ln.primaryPalaceName}) đối chiếu trực tiếp với chiều Phi Tứ Hóa của Đại Vận và Lưu Niên`,
    );
  }
  return parts.length > 0 ? ensureSentence(parts.join(', ')) : '';
}

function describeDynamicAnnualCoreBacPhai(
  spine: ChartNarrativeSpineV2,
  targetYear?: number,
  bacPhaiContext?: BacPhaiContextInput,
  chapterLedger?: ClauseLedger,
): string {
  const y = targetYear ?? 'đang xét';
  const dhStem = spine.daiHanStemVi;
  const lnStem = spine.luuNienStemVi;
  const dhLoc = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
  const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
  const lnLoc = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc');
  const lnKy = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
  const lnKhoa = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Khoa');
  const leadAlreadyCoveredDh = Boolean(
    chapterLedger &&
      [...chapterLedger.emittedRuleIds].some((id) => /BP-PHI-DH|DAI-VAN|DH-KY|DH-LOC/i.test(id)),
  );
  const clauses: string[] = [];
  if ((dhLoc || dhKy) && !leadAlreadyCoveredDh) {
    const dhItems = [dhLoc, dhKy]
      .filter((x): x is ReadingSihuaTransformInput => Boolean(x))
      .map((t) => `${t.starName} ${t.transformVi} nhập ${t.palaceName ?? t.branchVi ?? ''}`.trim());
    clauses.push(`can Đại Vận${dhStem ? ` ${dhStem}` : ''} phi ${dhItems.join(' và ')}`);
  }
  if (lnLoc || lnKy || lnKhoa) {
    const lnItems = [lnLoc, lnKhoa, lnKy]
      .filter((x): x is ReadingSihuaTransformInput => Boolean(x))
      .slice(0, 2)
      .map((t) => `${t.starName} ${t.transformVi} nhập ${t.palaceName ?? t.branchVi ?? ''}`.trim());
    clauses.push(`Lưu Niên ${y}${lnStem ? ` (can ${lnStem})` : ''} phi ${lnItems.join(' và ')}`);
  }
  const lncTag = bacPhaiContext?.laiNhanCung
    ? `, quy chiếu về trục Thể nơi ${bacPhaiContext.laiNhanCung.primaryPalaceName} (${bacPhaiContext.laiNhanCung.primaryBranchVi})`
    : '';
  if (clauses.length === 0) return '';
  return ensureSentence(`Trên tầng Phi Tinh động, ${clauses.join('; đồng thời ')}${lncTag}`);
}

function buildSiloAnnualPracticalImplicationVi(
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
  primary: TopicPalaceInput | undefined,
  spine: ChartNarrativeSpineV2,
  baziBlock: ChapterBaziBlockV2 | undefined,
  timing: ReadingTimingContextInput | undefined,
  targetYear?: number,
  bacPhaiContext?: BacPhaiContextInput,
): string {
  const y = targetYear ?? 'đang xét';
  const dhPalaceName = timing?.daiHanPalaceName ?? primary?.palaceName ?? 'cung nhập vận';
  const dhBranch = timing?.daiHanBranchVi ?? primary?.branchVi;
  const lnPalaceName = spine.activeLuuNienPalace?.palaceName;
  const lnBranch = spine.activeLuuNienPalace?.branchVi;
  const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
  const lnLoc = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc');
  const lnKy = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
  const isKhacHuong = baziBlock?.verdict === 'khac_huong';

  if (silo === 'bac-phai-phi-tinh') {
    const lncTag = bacPhaiContext?.laiNhanCung
      ? `trục Thể từ Lai Nhân Cung (${bacPhaiContext.laiNhanCung.primaryPalaceName})`
      : `trục Đại Vận ${dhPalaceName}`;
    const flowTag =
      lnLoc && (dhKy || lnKy)
        ? `tận dụng mũi ${lnLoc.starName} Hóa Lộc (${lnLoc.palaceName ?? ''}) để mở việc trọng tâm, đồng thời khóa chặt giới hạn cam kết trước mũi ${(lnKy ?? dhKy)!.starName} Hóa Kỵ (${(lnKy ?? dhKy)!.palaceName ?? ''})`
        : `bám sát chiều Phi Tứ Hóa Đại Vận – Lưu Niên để phân bổ lực đúng cung đón Lộc và tránh va chạm tại cung nhận Kỵ`;
    const tensionTag = isKhacHuong
      ? ' Do hai hệ Tử Vi – Bát Tự đang ở thế Khác hướng trong năm, cần chia kế hoạch thành từng nấc ngắn và giữ khoảng đệm an toàn.'
      : ' Giữ nhất quán nhịp tiến – thủ theo từng mùa vận để hòa hợp với chiều chuyển vận của năm.';
    return ensureSentence(
      `Trong năm ${y}, lấy ${lncTag} phối Đại Vận ${dhPalaceName}${dhBranch ? ` (${dhBranch})` : ''}${lnPalaceName ? ` và Lưu Niên ${lnPalaceName}` : ''} làm chuẩn điều phối: ${flowTag}.${tensionTag}`,
    );
  }

  // Toàn Thư Ch6 dedicated practicalImplicationVi
  const dhPlace = `${dhPalaceName}${dhBranch ? ` (${dhBranch})` : ''}`;
  const lnPlace = lnPalaceName ? `${lnPalaceName}${lnBranch ? ` (${lnBranch})` : ''}` : `năm ${y}`;
  const collisionCue =
    dhKy && lnLoc
      ? `nương theo lực mở của ${lnLoc.starName} Hóa Lộc (Lưu Niên) song luôn chừa khoảng phòng bị quanh ${dhKy.starName} Hóa Kỵ (Đại Hạn)`
      : `bám sát nhịp hội chiếu của Đại Hạn ${dhPlace} kết hợp biến động Lưu Niên ${lnPlace}`;
  const baziCue = isKhacHuong
    ? ' Trước thế Khác hướng với Lưu Niên Bát Tự, nên chia nhỏ mục tiêu năm theo từng mùa vận và duy trì quỹ dự phòng trước các bước ngoặt lớn.'
    : ' Giữ lộ trình hành động có mốc đối soát theo từng mùa vận để chuyển hóa điểm sáng của vận năm thành kết quả bền vững.';
  return ensureSentence(
    `Trong vận trình năm ${y} theo Toàn Thư, đặt kế hoạch trên trục Đại Hạn ${dhPlace} giao thoa Lưu Niên ${lnPlace}: ${collisionCue}.${baziCue}`,
  );
}

function buildBacPhaiGuidanceBullets(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly spine: ChartNarrativeSpineV2;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly targetYear?: number | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
}): readonly string[] {
  const { id, palaces, allPalaces, spine, timing, targetYear, bacPhaiContext } = params;
  const primary = palaces[0];
  const primaryName = primary?.palaceName ?? 'bản cung';
  const primaryBranch = primary?.branchVi ?? '';
  const place = primaryBranch ? `${primaryName} (${primaryBranch})` : primaryName;
  const lnc = bacPhaiContext?.laiNhanCung;
  const isNoi = lnc?.palaceGroup === 'LUC_NOI_CUNG';
  const lncLabel = lnc
    ? id === 'ban-than'
      ? `Lai Nhân Cung tại ${lnc.primaryPalaceName} (${lnc.primaryBranchVi}, ${isNoi ? 'Lục Nội Cung' : 'Lục Ngoại Cung'})`
      : id === 'nghe'
        ? `trục ${lnc.primaryPalaceName} (${isNoi ? 'thế tự lực Lục Nội' : 'thế đối ngoại Lục Ngoại'})`
        : id === 'tai-dien'
          ? `gốc Lai Nhân nơi ${lnc.primaryPalaceName} (${lnc.primaryBranchVi})`
          : id === 'tinh-cam'
            ? `mạch Thể – Dụng phát từ ${lnc.primaryPalaceName}`
            : `cung gốc ${lnc.primaryPalaceName} (${lnc.primaryBranchVi})`
    : 'trục Lai Nhân Cung';
  const focusBranches = new Set(palaces.map((p) => p.branchIndex));
  const oppIdx = primary ? getXungChieuIndex(primary.branchIndex) : -1;

  const axisSelf = (bacPhaiContext?.selfTransforms ?? []).find(
    (st) => (focusBranches.has(st.branchIndex) || st.branchIndex === oppIdx) && Boolean(st.starName),
  );
  const axisKyFlight = (bacPhaiContext?.outboundFlights ?? []).find(
    (f) =>
      f.transform === 'Hóa Kỵ' &&
      (focusBranches.has(f.fromBranchIndex) || focusBranches.has(f.targetBranchIndex) || f.targetBranchIndex === oppIdx),
  );
  const axisLocFlight = (bacPhaiContext?.outboundFlights ?? []).find(
    (f) => f.transform === 'Hóa Lộc' && (focusBranches.has(f.fromBranchIndex) || focusBranches.has(f.targetBranchIndex)),
  );

  const dhName = timing?.daiHanPalaceName ?? spine.activeDaiHanPalace?.palaceName ?? primaryName;
  const dhBranch = timing?.daiHanBranchVi ?? spine.activeDaiHanPalace?.branchVi ?? '';
  const dhStem = timing?.daiHanStemVi ?? spine.daiHanStemVi;
  const lnName = spine.activeLuuNienPalace?.palaceName;
  const lnBranch = spine.activeLuuNienPalace?.branchVi;
  const y = targetYear ?? 'đang xét';

  const selfDesc = axisSelf
    ? `${axisSelf.starName} ${axisSelf.kind === 'huong_tam' ? 'Hướng Tâm Tự Hóa' : 'Ly Tâm Tự Hóa'} ${axisSelf.transform.replace(/^Hóa\s+/i, '')} tại ${axisSelf.palaceName}`
    : undefined;

  const out: string[] = [];

  switch (id) {
    case 'ban-than': {
      out.push(
        isNoi
          ? `Lấy ${lncLabel} làm điểm tựa Thể–Dụng: chủ động tự quyết hướng đi cốt lõi từ nội lực bản thân thay vì lệ thuộc hoàn cảnh bên ngoài.`
          : `Nương theo ${lncLabel}, tận dụng thế tương tác nhân duyên và hợp tác đúng người để chuyển hóa lực Phi Tứ Hóa thành sức bật cho cung ${place}.`,
      );
      if (selfDesc) {
        out.push(
          `Theo dõi sát nhịp chuyển pha của ${selfDesc}: giữ điểm neo kỷ luật cá nhân rõ ràng để dòng khí Tự Hóa chuyển thành năng lực tự điều chỉnh tỉnh táo.`,
        );
      } else if (axisKyFlight) {
        out.push(
          `Kiểm soát điểm chấp niệm nơi mũi ${axisKyFlight.fromPalaceName} phi ${axisKyFlight.starName} Hóa Kỵ nhập ${axisKyFlight.targetPalaceName}, tách bạch nguyên tắc hành sự với áp lực cảm xúc.`,
        );
      } else {
        out.push(
          `Đọc xuyên suốt 4 mũi Sinh Niên Tứ Hóa từ ${lncLabel} về trục ${place} để phân biệt rõ mảng cần dồn công với mảng cần giữ chừng mực.`,
        );
      }
      out.push(
        `Đối chiếu tầng Phi Hóa của Đại Vận ${dhName}${dhBranch ? ` (${dhBranch})` : ''}${dhStem ? ` can ${dhStem}` : ''} với cung ${place} trong năm ${y}, chỉ mở rộng cam kết lớn vào những chặng thuận Lộc–Khoa.`,
      );
      break;
    }
    case 'nghe': {
      out.push(
        axisLocFlight
          ? `Khai thác mạch Phi Cung ${axisLocFlight.fromPalaceName} phi ${axisLocFlight.starName} Hóa Lộc nhập ${axisLocFlight.targetPalaceName} để tập trung vào lĩnh vực tạo giá trị chuyên môn đo đếm được.`
          : `Đặt lộ trình sự nghiệp tại ${place} theo thế ${isNoi ? 'tự chủ chuyên sâu của Lục Nội Cung' : 'kết nối đối ngoại của Lục Ngoại Cung'} từ ${lncLabel}.`,
      );
      out.push(
        selfDesc
          ? `Vì trục Quan Lộc có ${selfDesc}, cần chủ động xây khung kế hoạch theo từng chặng và lưu trữ chuẩn mực nghề nghiệp rõ ràng để tránh đứt mạch khi chuyển pha.`
          : axisKyFlight
            ? `Chốt rành mạch phạm vi trách nhiệm tại trục ${axisKyFlight.fromPalaceName} – ${axisKyFlight.targetPalaceName} nhằm hóa giải lực cản từ mũi ${axisKyFlight.starName} Hóa Kỵ.`
            : `Dùng trục Phi Tứ Hóa từ Quan Lộc sang Mệnh – Tài làm thước đo chọn đầu việc cốt lõi, tránh phân tán sang nhánh phụ thiếu lực Lộc–Khoa.`,
      );
      out.push(
        `Trong năm ${y}, soi chiếu mũi Phi Hóa của Đại Vận ${dhName}${lnName ? ` phối Lưu Niên ${lnName}` : ''} lên cung Quan Lộc để chọn đúng nhịp đổi phương thức hoặc củng cố vị thế.`,
      );
      break;
    }
    case 'tai-dien': {
      out.push(
        `Quản trị dòng tiền và điền sản lấy ${lncLabel} làm trung tâm điều phối Thể–Dụng: khóa chặt tỷ trọng tích sản nền ở cung Khố (Điền Trạch) tách riêng phần vốn lưu chuyển.`,
      );
      out.push(
        selfDesc
          ? `Trước thế ${selfDesc}, lập ngưỡng kiểm duyệt chi tiêu và thanh khoản rành mạch bằng văn bản để không bị biến động Tự Hóa kéo lệch kế hoạch tài sản.`
          : axisKyFlight
            ? `Kiểm soát chặt dòng tiền trên trục ${axisKyFlight.fromPalaceName} phi ${axisKyFlight.starName} Hóa Kỵ nhập ${axisKyFlight.targetPalaceName}, giữ quỹ dự phòng trước mọi khoản cam kết dài hạn.`
            : `Rà soát đồng thời cung Tài Bạch và Điền Trạch theo chiều Phi Lộc – Phi Kỵ để bảo toàn dòng vào và ngăn hao hụt tại cung Khố.`,
      );
      out.push(
        `Khớp nhịp tích lũy năm ${y} theo chiều Phi Tứ Hóa Đại Vận ${dhName}${dhStem ? ` (can ${dhStem})` : ''}${lnName ? ` và Lưu Niên ${lnName}` : ''}, ưu tiên giao dịch minh bạch pháp lý và tránh đầu tư dàn trải.`,
      );
      break;
    }
    case 'tinh-cam': {
      out.push(
        axisLocFlight
          ? `Bồi đắp mạch gắn kết theo chiều ${axisLocFlight.fromPalaceName} phi ${axisLocFlight.starName} Hóa Lộc nhập ${axisLocFlight.targetPalaceName}, giữ nhịp trao đổi ấm áp và ghi nhận thực chất vai trò của nhau.`
          : `Đặt ứng xử gia đạo nơi cung ${place} trên nền ${lncLabel}, phân rõ ranh giới việc chung – việc riêng để duy trì độ tin cậy dài lâu.`,
      );
      out.push(
        selfDesc
          ? `Nhận diện sớm tác động từ ${selfDesc} trên trục Phu Thê – Quan Lộc: chủ động giữ lời ăn tiếng nói rành mạch và không mang áp lực công việc vào không khí gia đình.`
          : axisKyFlight
            ? `Chủ động tháo gỡ khác biệt sớm trước mũi ${axisKyFlight.fromPalaceName} phi ${axisKyFlight.starName} Hóa Kỵ tác động trục Phu Thê, tránh để im lặng kéo dài thành rạn nứt.`
            : `Theo dõi tương tác Phi Hóa giữa cung Mệnh và cung Phu Thê để dung hòa kỳ vọng hai phía qua đối thoại định kỳ.`,
      );
      out.push(
        `Trong chu kỳ Đại Vận ${dhName}${dhBranch ? ` (${dhBranch})` : ''} năm ${y}${lnName ? ` (Lưu Niên ${lnName})` : ''}, ưu tiên những cam kết gia đạo thiết thực và chừa khoảng thời gian riêng ổn định cho đời sống lứa đôi.`,
      );
      break;
    }
    case 'theo-nam': {
      const dhLoc = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
      const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const lnLoc = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc');
      const lnKy = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      out.push(
        dhLoc || lnLoc
          ? `Dồn lực năm ${y} vào cung đón Lộc động (${[dhLoc && `${dhLoc.starName} Đại Vận nhập ${dhLoc.palaceName ?? ''}`, lnLoc && `${lnLoc.starName} Lưu Niên nhập ${lnLoc.palaceName ?? ''}`].filter(Boolean).join('; ')}), lấy ${lncLabel} làm gốc giữ nhịp.`
          : `Bám sát trục Đại Vận ${dhName}${dhBranch ? ` (${dhBranch})` : ''} đối chiếu ${lncLabel} để tập trung nguồn lực vào mục tiêu cốt lõi trong năm ${y}.`,
      );
      out.push(
        dhKy || lnKy
          ? `Đặt ngưỡng phòng thủ rõ tại các cung chịu Kỵ động (${[dhKy && `${dhKy.starName} Đại Vận tại ${dhKy.palaceName ?? ''}`, lnKy && `${lnKy.starName} Lưu Niên tại ${lnKy.palaceName ?? ''}`].filter(Boolean).join('; ')}), tránh ký kết vội vàng vào các tháng kích hoạt xung trục.`
          : `Rà soát các điểm Tự Hóa trên trục Đại Vận ${dhName} – Lưu Niên ${lnName ?? y} để chủ động giảm tốc khi phát sinh biến số.`,
      );
      out.push(
        `Kết hợp chiều Phi Tứ Hóa Đại Vận ${dhName}${dhStem ? ` (can ${dhStem})` : ''} với Lưu Niên ${lnName ?? y}${lnBranch ? ` (${lnBranch})` : ''} và đối chiếu Bát Tự lưu niên, chia kế hoạch năm ${y} thành từng chặng ngắn có mốc kiểm chứng.`,
      );
      break;
    }
  }

  // Ensure every bullet is clean and uses Đại Vận (never Đại Hạn!)
  return out.slice(0, 3).map((b) => ensureSentence(b.replace(/Đại Hạn/g, 'Đại Vận')));
}

function deriveBacPhaiChapterDirection(
  domainId: CoreChapterDomain,
  palaces: readonly TopicPalaceInput[],
  spine: ChartNarrativeSpineV2,
  bacPhaiContext?: BacPhaiContextInput,
): 'steady' | 'friction' | 'undetermined' {
  let steady = 0;
  let friction = 0;
  const focusBranches = new Set(palaces.map((p) => p.branchIndex));

  if (domainId === 'theo-nam') {
    for (const col of spine.sihuaCollisions) {
      if (col.kind === 'song_loc' || col.kind === 'khoa_giai') steady += 2;
      else if (col.kind === 'trung_ky' || col.kind === 'ky_xung') friction += 2;
    }
    const dhBranch = spine.activeDaiHanPalace?.branchIndex;
    const dhAxis =
      dhBranch !== undefined
        ? new Set([dhBranch, getXungChieuIndex(dhBranch), ...getTamHopIndices(dhBranch)])
        : focusBranches;
    for (const t of [...spine.daiHanSihua, ...spine.luuNienSihua]) {
      if (t.branchIndex === undefined || !dhAxis.has(t.branchIndex)) continue;
      if (t.transformVi === 'Hóa Lộc' || t.transformVi === 'Hóa Khoa') steady += 1;
      else if (t.transformVi === 'Hóa Kỵ') friction += 1;
    }
    if (steady > friction) return 'steady';
    if (friction > steady) return 'friction';
    return 'undetermined';
  }

  // Natal chapters (ban-than, nghe, tai-dien, tinh-cam): weigh Lai Nhân Cung Lục Nội/Ngoại,
  // seated natal Tứ Hóa, and outbound Lộc vs Kỵ flights on the chapter's focus palaces.
  if (bacPhaiContext?.laiNhanCung) {
    const ln = bacPhaiContext.laiNhanCung;
    if (ln.palaceGroup === 'LUC_NOI_CUNG' && (domainId === 'ban-than' || focusBranches.has(ln.primaryBranchIndex))) {
      steady += 2;
    }
  }
  for (const p of palaces) {
    for (const s of [...p.majorStars, ...p.minorStars, ...p.borrowedMajorStars]) {
      if (s.sihuaTransform === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Quyền' || s.sihuaTransform === 'Hóa Khoa') {
        steady += 1;
      } else if (s.sihuaTransform === 'Hóa Kỵ') {
        friction += 1;
      }
    }
  }
  for (const f of bacPhaiContext?.outboundFlights ?? []) {
    if (!focusBranches.has(f.fromBranchIndex) && !focusBranches.has(f.targetBranchIndex)) continue;
    if (f.transform === 'Hóa Lộc' || f.transform === 'Hóa Khoa') steady += 1;
    else if (f.transform === 'Hóa Kỵ' && (f.isXungMenh || f.isXungDoiCung)) friction += 1;
  }
  if (steady > friction) return 'steady';
  if (friction > steady) return 'friction';
  return 'undetermined';
}

function deriveToanThuChapterDirection(
  domainId: CoreChapterDomain,
  siloRules: readonly SiloMatchedRuleInput[],
  palaces: readonly TopicPalaceInput[],
): 'steady' | 'friction' | 'undetermined' {
  if (siloRules.length === 0 && palaces.length === 0) return 'undetermined';
  let score = 0;
  for (const r of siloRules) {
    const w = r.stratum === 1 ? 1.5 : 1.0;
    if (r.polarity === 'CAT') score += w;
    else if (r.polarity === 'HUNG') score -= w;
  }
  const corePalaces = domainId === 'theo-nam' ? palaces : palaces.slice(0, 2);
  for (const p of corePalaces) {
    for (const s of p.majorStars) {
      const br = formatBrightnessVi(s.brightness);
      if (br === 'Miếu' || br === 'Vượng' || br === 'Đắc') score += 0.6;
      else if (br === 'Hãm' || br === 'Bất đắc địa') score -= 0.6;
      if (s.sihuaTransform === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Khoa' || s.sihuaTransform === 'Hóa Quyền') {
        score += 0.6;
      } else if (s.sihuaTransform === 'Hóa Kỵ') {
        score -= 0.8;
      }
    }
    if (p.tuanTrung || p.trietLo) score -= 0.3;
  }
  if (score >= 0.4) return 'steady';
  if (score <= -0.4) return 'friction';
  if (siloRules.some((r) => r.polarity !== 'TRUNG')) {
    if (score > 0) return 'steady';
    if (score < 0) return 'friction';
    const top = siloRules[0];
    if (top && top.polarity !== 'TRUNG') return top.polarity === 'CAT' ? 'steady' : 'friction';
  }
  return 'undetermined';
}

function applySiloDirectionToBaziBlock(
  baseBlock: ChapterBaziBlockV2 | undefined,
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
  siloRules: readonly SiloMatchedRuleInput[],
  domainId: CoreChapterDomain,
  opts?: {
    readonly palaces?: readonly TopicPalaceInput[] | undefined;
    readonly spine?: ChartNarrativeSpineV2 | undefined;
    readonly bacPhaiContext?: BacPhaiContextInput | undefined;
  },
): ChapterBaziBlockV2 | undefined {
  if (!baseBlock) return baseBlock;
  const scopedRules =
    domainId === 'theo-nam' ? siloRules.filter(isDynamicTimingSiloRule) : siloRules;
  let schoolDir = aggregateSiloRulesDirection(scopedRules);
  if (schoolDir === 'undetermined' && silo === 'bac-phai-phi-tinh' && opts?.spine) {
    schoolDir = deriveBacPhaiChapterDirection(
      domainId,
      opts.palaces ?? [],
      opts.spine,
      opts.bacPhaiContext,
    );
  }
  if (schoolDir === 'undetermined' && silo === 'toan-thu') {
    schoolDir = deriveToanThuChapterDirection(domainId, scopedRules, opts?.palaces ?? []);
    if (schoolDir === 'undetermined' && domainId === 'theo-nam' && opts?.spine) {
      schoolDir = deriveBacPhaiChapterDirection(domainId, opts.palaces ?? [], opts.spine, undefined);
    }
  }
  if (schoolDir === 'undetermined' || baseBlock.baziDirection === 'undetermined') {
    return baseBlock;
  }
  const schoolLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
  const isSame = schoolDir === baseBlock.baziDirection;
  const verdict = isSame ? 'cung_huong' : 'khac_huong';
  const verdictLabelVi = isSame ? 'Cùng hướng' : 'Khác hướng';
  const dirWord = (d: 'steady' | 'friction') =>
    d === 'steady' ? 'chiều thuận nâng đỡ' : 'chiều cần siết kỷ luật trước ma sát';
  const comparisonByDomain: Readonly<Record<CoreChapterDomain, { readonly same: string; readonly diff: string }>> = {
    'ban-than': {
      same: `Đối chiếu hai hệ độc lập trên nền bản mệnh: ${schoolLabel} và Bát Tự cùng ghi nhận ${dirWord(schoolDir)}, củng cố độ nhất quán cho cốt cách và định hướng tự thân.`,
      diff: `Đối chiếu hai hệ độc lập trên nền bản mệnh: ${schoolLabel} nghiêng về ${dirWord(schoolDir)}, trong khi Bát Tự lại chỉ về ${dirWord(baseBlock.baziDirection)} — cần giữ song song hai góc nhìn thay vì gộp về một chiều.`,
    },
    nghe: {
      same: `Soi chéo đường sự nghiệp giữa hai hệ độc lập: cả ${schoolLabel} lẫn nguyệt lệnh Bát Tự đều gặp nhau ở ${dirWord(schoolDir)}, tạo căn cứ rõ ràng cho trục quan lộc.`,
      diff: `Soi chéo đường sự nghiệp giữa hai hệ độc lập: ${schoolLabel} nghiêng về ${dirWord(schoolDir)}, còn nguyệt lệnh Bát Tự chỉ về ${dirWord(baseBlock.baziDirection)} — cần cân cả đà tiến lẫn giới hạn rủi ro.`,
    },
    'tai-dien': {
      same: `Đối chiếu mạch tài – điền trên hai hệ độc lập: ${schoolLabel} và Tài tinh Bát Tự đồng thuận ở ${dirWord(schoolDir)}, củng cố kỷ luật quản trị dòng tiền và tích sản.`,
      diff: `Đối chiếu mạch tài – điền trên hai hệ độc lập: ${schoolLabel} nghiêng về ${dirWord(schoolDir)}, trong khi Tài tinh Bát Tự lại thiên về ${dirWord(baseBlock.baziDirection)} — cần đọc tách bạch cả hai tín hiệu.`,
    },
    'tinh-cam': {
      same: `Soi song song trục gia đạo giữa hai hệ độc lập: ${schoolLabel} và chi ngày Bát Tự cùng chỉ về ${dirWord(schoolDir)} cho nhịp gắn kết lâu dài.`,
      diff: `Soi song song trục gia đạo giữa hai hệ độc lập: ${schoolLabel} nghiêng về ${dirWord(schoolDir)}, còn chi ngày Bát Tự lưu ý ${dirWord(baseBlock.baziDirection)} — cần giữ đối thoại chừng mực.`,
    },
    'theo-nam': {
      same: `Đối chiếu vận trình năm trên hai hệ độc lập: ${schoolLabel} và lưu niên Bát Tự cùng đồng quy ở ${dirWord(schoolDir)} cho toàn chu kỳ.`,
      diff: `Đối chiếu vận trình năm trên hai hệ độc lập: ${schoolLabel} nghiêng về ${dirWord(schoolDir)}, trong khi lưu niên Bát Tự lại chỉ về ${dirWord(baseBlock.baziDirection)} — cần giữ song song hai góc nhìn thay vì gộp về một chiều.`,
    },
  };
  const comparisonSummaryVi = isSame ? comparisonByDomain[domainId].same : comparisonByDomain[domainId].diff;
  const practicalByDomain: Readonly<Record<CoreChapterDomain, { readonly same: string; readonly diff: string }>> = {
    'ban-than': {
      same: 'Hướng thực hành: hai hệ đồng quy nên giữ nhất quán nhịp rèn nền kỷ luật và tránh đổi hướng theo cảm xúc ngắn hạn.',
      diff: 'Hướng thực hành: đặt hai tín hiệu song song, tận dụng mặt vững của nền bản mệnh đồng thời giữ khoảng dừng kiểm chứng trước bước ngoặt.',
    },
    nghe: {
      same: 'Hướng thực hành: hai hệ đồng quy về hướng nghề nghiệp, ưu tiên bám lộ trình chuyên môn có chuẩn mực đối chiếu rõ ràng theo từng chặng.',
      diff: 'Hướng thực hành: thử nghiệm bước mở rộng nghề nghiệp theo từng nấc ngắn có mốc kiểm chứng để dung hòa hai tín hiệu trái chiều.',
    },
    'tai-dien': {
      same: 'Hướng thực hành: hai hệ cùng chỉ một nhịp tài chính, ưu tiên giữ kỷ luật ngân sách và tách bạch lớp tích sản lõi với phần xoay vòng.',
      diff: 'Hướng thực hành: giữ tỷ trọng quỹ dự phòng vững và kiểm chứng thanh khoản kỹ trước mọi quyết định tài sản khó đảo ngược.',
    },
    'tinh-cam': {
      same: 'Hướng thực hành: hai hệ đồng điệu về mạch tình cảm, ưu tiên duy trì nhịp trao đổi minh bạch và thống nhất kỳ vọng thực tế từ sớm.',
      diff: 'Hướng thực hành: đọc song song cả hai góc nhìn, làm chậm cam kết lớn và giữ đối thoại tôn trọng khi phát sinh khác biệt.',
    },
    'theo-nam': {
      same: 'Hướng thực hành: hai hệ cùng nhấn mạnh nhịp vận năm, ưu tiên bám trục trọng tâm lõi và chốt gọn từng mốc hành động.',
      diff: 'Hướng thực hành: chia kế hoạch năm thành từng chặng ngắn có phương án dự phòng để dung hòa lực thuận và điểm cản của hai hệ.',
    },
  };
  return {
    ...baseBlock,
    verdict,
    verdictLabelVi,
    tuviDirection: schoolDir,
    comparisonSummaryVi,
    practicalShiftVi: isSame ? practicalByDomain[domainId].same : practicalByDomain[domainId].diff,
  };
}

function findNamedSelfTransformLabel(
  palaceName: string,
  kindHint: 'ly_tam' | 'huong_tam' | undefined,
  bacPhaiContext: BacPhaiContextInput | undefined,
): string | undefined {
  if (!bacPhaiContext) return undefined;
  const selfHits = (bacPhaiContext.selfTransforms ?? []).filter(
    (st) =>
      st.palaceName === palaceName &&
      (!kindHint || (kindHint === 'ly_tam' ? st.kind !== 'huong_tam' : st.kind === 'huong_tam')) &&
      Boolean(st.starName) &&
      Boolean(st.transform),
  );
  if (selfHits.length > 0) {
    const labels = selfHits.slice(0, 2).map((st) => {
      const kLabel = st.kind === 'huong_tam' ? 'Hướng Tâm Tự Hóa' : 'Ly Tâm Tự Hóa';
      const hoaShort = st.transform.replace(/^Hóa\s+/i, '').trim();
      return `${st.starName} ${kLabel} ${hoaShort}`;
    });
    return joinListVi(labels);
  }
  // Fallback to outboundFlights with isSelfTransform === true
  const selfFlights = (bacPhaiContext.outboundFlights ?? []).filter(
    (f) => f.fromPalaceName === palaceName && f.isSelfTransform && Boolean(f.starName) && Boolean(f.transform),
  );
  if (selfFlights.length > 0) {
    const labels = selfFlights.slice(0, 2).map((f) => {
      const hoaShort = f.transform.replace(/^Hóa\s+/i, '').trim();
      return `${f.starName} Ly Tâm Tự Hóa ${hoaShort}`;
    });
    return joinListVi(labels);
  }
  return undefined;
}

function gateToanThuProseByBrightness(
  text: string,
  palaceName: string,
  allPalaces: readonly TopicPalaceInput[],
): string {
  const palace = allPalaces.find((p) => p.palaceName === palaceName);
  if (!palace) return text;

  let out = text;
  const sun = palace.majorStars.find((s) => s.name === 'Thái Dương');
  const sunBr = sun ? localizeBrightnessVi(sun.brightness) : undefined;
  const hasKyInPalace = [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.sihuaTransform === 'Hóa Kỵ',
  );
  const kyHost = [...palace.majorStars, ...palace.minorStars].find(
    (s) => s.sihuaTransform === 'Hóa Kỵ',
  );

  // Gate Thái Dương (Bất đắc địa / Hãm) or đồng cung Hóa Kỵ: NEVER "quang minh, hào phóng"!
  if (
    sun &&
    (sunBr === 'Bất đắc địa' || sunBr === 'Hãm' || hasKyInPalace) &&
    /quang minh,\s*hào phóng/i.test(out)
  ) {
    const brDesc = sunBr ?? 'ẩn sáng';
    const kyNote = kyHost ? ` lại đồng cung ${kyHost.name} Hóa Kỵ` : '';
    out = out.replace(
      /Thái Dương[^.!?]*quang minh,\s*hào phóng[^.!?]*[.!?]?/i,
      `Thái Dương tại ${palace.palaceName} (${palace.branchVi}) ở thế ${brDesc}${kyNote} nên ánh sáng thiên về nội liễm, cần tôi luyện qua thực tế và giữ nề nếp minh bạch để bộc lộ khí độ đảm đương.`,
    );
  }

  // Gate Thiên Lương (Hãm / Bất đắc địa): NEVER "tỏa sáng"!
  const luong = palace.majorStars.find((s) => s.name === 'Thiên Lương');
  const luongBr = luong ? localizeBrightnessVi(luong.brightness) : undefined;
  if (
    luong &&
    (luongBr === 'Hãm' || luongBr === 'Bất đắc địa') &&
    /Thiên Lương[^.!?]*tỏa sáng/i.test(out)
  ) {
    const quyenNote = luong.sihuaTransform === 'Hóa Quyền' ? ' dù có Hóa Quyền trợ lực' : '';
    out = out.replace(
      /Thiên Lương([^.!?]{0,36})tỏa sáng/i,
      `Thiên Lương tọa ${luongBr} tại ${palace.branchVi}${quyenNote} cần đi qua rèn giũa thực tế, giữ bền uy tín`,
    );
  }

  return out;
}

function formatSiloRuleSentence(
  rule: SiloMatchedRuleInput,
  stageOrAge?: LifeStageId | number,
  opts?: {
    readonly allPalaces?: readonly TopicPalaceInput[] | undefined;
    readonly bacPhaiContext?: BacPhaiContextInput | undefined;
    readonly spine?: ChartNarrativeSpineV2 | undefined;
  },
): string {
  let rawClaim = stripRepeatedDisclaimers(rule.claimVi);
  // 1. Brightness-aware Toàn Thư gating & replace thin `"Theo bản Can hóa Toàn Thư..."` stubs!
  if (rule.silo === 'toan-thu' && opts?.allPalaces && opts.allPalaces.length > 0) {
    rawClaim = gateToanThuProseByBrightness(rawClaim, rule.palace, opts.allPalaces);
    if (/^Theo bản Can hóa Toàn Thư/i.test(rawClaim)) {
      const targetPal = opts.allPalaces.find((p) => p.palaceName === rule.palace);
      const hoaMatch = rawClaim.match(/Hóa\s+(Lộc|Quyền|Khoa|Kỵ)/i);
      const hoaName = hoaMatch ? `Hóa ${hoaMatch[1]!}` : undefined;
      const hostStar =
        targetPal && hoaName
          ? [...targetPal.majorStars, ...targetPal.minorStars].find((s) => s.sihuaTransform === hoaName)
          : undefined;
      if (targetPal && hoaName && hostStar) {
        const starLabel = formatStarLabelLocalized(hostStar, 'toan-thu');
        const richByHoa: Readonly<Record<string, string>> = {
          'Hóa Lộc': `Tại cung ${targetPal.palaceName} (${targetPal.branchVi}), ${starLabel} mở lộc khí bản mệnh, giúp sinh kế và cơ hội đến thuận tay khi biết giữ nếp bền bỉ.`,
          'Hóa Quyền': `Tại cung ${targetPal.palaceName} (${targetPal.branchVi}), ${starLabel} tăng lực nắm chủ động và tiếng nói thực tế, càng trải qua việc khó uy tín càng vững.`,
          'Hóa Khoa': `Tại cung ${targetPal.palaceName} (${targetPal.branchVi}), ${starLabel} tôn thêm thanh danh học thuật, cách xử sự nhã nhặn và gặp quý nhân gỡ rối đúng lúc.`,
          'Hóa Kỵ': `Tại cung ${targetPal.palaceName} (${targetPal.branchVi}), ${starLabel} kéo tâm sức dồn sâu vào chuyện bản cung, dễ nảy trắc trở nếu cố chấp nhưng cũng rèn nên độ kín kẽ.`,
        };
        rawClaim = richByHoa[hoaName] ?? rawClaim.replace(/^Theo bản Can hóa Toàn Thư,\s*/i, '');
      } else {
        rawClaim = rawClaim.replace(/^Theo bản Can hóa Toàn Thư,\s*/i, '');
      }
    }
    rawClaim = localizeRawBrightnessInProse(rawClaim, 'toan-thu');
  }
  // 2. Named Tự Hóa & exact Hướng Tâm direction enforcement for Bắc Phái Phi Tinh
  if (rule.silo === 'bac-phai-phi-tinh') {
    rawClaim = rewriteHuongTamDirectionVi(
      rawClaim,
      rule.palace,
      opts?.allPalaces,
      opts?.bacPhaiContext,
      opts?.spine,
    );
    rawClaim = stripBrightnessForBacPhai(rawClaim).replace(/Đại Hạn/g, 'Đại Vận');
  }
  if (rule.silo === 'bac-phai-phi-tinh' && /(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa/i.test(rawClaim)) {
    const isHuongTam = /Hướng Tâm\s+Tự Hóa/i.test(rawClaim);
    const hasExactHoa = /(?:Hóa|Tự Hóa)\s+(?:Lộc|Quyền|Khoa|Kỵ)/i.test(rawClaim);
    const hasCoreStar = new RegExp([...MAJOR_STAR_SET, ...BAC_PHAI_AUX_STAR_SET].join('|')).test(rawClaim);
    if (!hasExactHoa || !hasCoreStar) {
      const named = findNamedSelfTransformLabel(
        rule.palace,
        isHuongTam ? 'huong_tam' : 'ly_tam',
        opts?.bacPhaiContext,
      );
      if (named) {
        rawClaim = rawClaim.replace(
          /((?:Cung\s+)?[^\n.:,;]{2,25}?)\s+có\s+(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa\s*:?\s*/i,
          `$1 xuất hiện ${named} — `,
        );
      } else {
        // If no exact star + Hóa can be verified on this palace, omit vague unnamed Tự Hóa claim
        return '';
      }
    }
  }
  const cleaned = sanitizeConsumerProse(
    calibratePalaceAndAgeCue(rawClaim, rule.palace, stageOrAge),
  );
  if (!cleaned || isBareLeadInStub(cleaned)) return '';
  return ensureSentence(cleaned);
}

function describeBacPhaiChapterPhiTinhSummary(
  id: CoreChapterDomain,
  palaces: readonly TopicPalaceInput[],
  bacPhaiContext: BacPhaiContextInput | undefined,
  allPalaces?: readonly TopicPalaceInput[],
  spine?: ChartNarrativeSpineV2,
  chapterLedger?: ClauseLedger,
): string | undefined {
  if (!bacPhaiContext) return undefined;
  const lienHoan = analyzeBacPhaiLienHoan(allPalaces ?? palaces, bacPhaiContext);
  const parts: string[] = [];
  if ((id === 'ban-than' || id === 'tai-dien') && bacPhaiContext.laiNhanCung) {
    const ln = bacPhaiContext.laiNhanCung;
    const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
    const lnSelfNamed = ln.isTuHoaOnLaiNhan
      ? findNamedSelfTransformLabel(ln.primaryPalaceName, undefined, bacPhaiContext)
      : undefined;
    const tuHoaTail =
      lnSelfNamed && !hasAlreadyEmittedTuHoa(lnSelfNamed, chapterLedger)
        ? `, đồng thời có ${lnSelfNamed} ngay trên trục Thể`
        : '';
    const isAllNoi = ln.noiCungFlightCount >= 3 && ln.ngoaiCungFlightCount === 0;
    const ngoaiLabel = isAllNoi
      ? 'Lục Ngoại Cung (giữ mạch tự lực hoàn toàn)'
      : 'Lục Ngoại Cung (Tha Cung)';
    const dungTail =
      lienHoan.theDung?.locTargetSummary || lienHoan.theDung?.kyTargetSummary
        ? `; ${[
            lienHoan.theDung.locTargetSummary ? `Dụng Lộc về ${lienHoan.theDung.locTargetSummary}` : '',
            lienHoan.theDung.kyTargetSummary ? `Dụng Kỵ về ${lienHoan.theDung.kyTargetSummary}` : '',
          ]
            .filter(Boolean)
            .join(', ')}`
        : '';
    parts.push(
      `Lai Nhân Cung đặt tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${isNoi ? 'Lục Nội Cung (thế Ngã Cung tự thân chủ động cầm lái)' : 'Lục Ngoại Cung (thế Tha Cung mượn nhân duyên và môi trường bên ngoài làm đòn bẩy)'}, phân bổ ${ln.noiCungFlightCount} Hóa nhập Lục Nội (Ngã Cung) và ${ln.ngoaiCungFlightCount} Hóa nhập ${ngoaiLabel}${dungTail}${tuHoaTail}`,
    );
  }
  const focusBranches = new Set(palaces.map((p) => p.branchIndex));
  const flights = (bacPhaiContext.outboundFlights ?? []).filter((f) => focusBranches.has(f.fromBranchIndex));
  const loc = flights.find((f) => f.transform === 'Hóa Lộc');
  const ky = flights.find((f) => f.transform === 'Hóa Kỵ');
  const flightBits: string[] = [];
  if (loc) {
    const cand = loc.isSelfTransform
      ? `${loc.fromPalaceName} xuất hiện ${loc.starName} Ly Tâm Tự Hóa Lộc`
      : `${loc.fromPalaceName} phi ${loc.starName} Hóa Lộc nhập ${loc.targetPalaceName} (${loc.targetBranchVi})`;
    if (!hasAlreadyEmittedTuHoa(cand, chapterLedger)) {
      flightBits.push(cand);
    }
  }
  if (ky) {
    if (ky.isSelfTransform) {
      const cand = `${ky.fromPalaceName} xuất hiện ${ky.starName} Ly Tâm Tự Hóa Kỵ`;
      if (!hasAlreadyEmittedTuHoa(cand, chapterLedger)) {
        flightBits.push(cand);
      }
    } else {
      const clash = ky.isXungMenh
        ? ', xung thẳng Mệnh'
        : ky.oppositePalaceName
          ? `, xung ${ky.oppositePalaceName}`
          : '';
      flightBits.push(`${ky.fromPalaceName} phi ${ky.starName} Hóa Kỵ nhập ${ky.targetPalaceName}${clash}`);
    }
  }

  // Named self-transforms on focus palaces (always keep Hướng Tâm direction canonical)
  const namedSelfs = (bacPhaiContext.selfTransforms ?? [])
    .filter((st) => focusBranches.has(st.branchIndex) && Boolean(st.starName) && Boolean(st.transform))
    .slice(0, 1);
  for (const st of namedSelfs) {
    const hoaShort = st.transform.replace(/^Hóa\s+/i, '').trim();
    const kLabel = st.kind === 'huong_tam' ? 'Hướng Tâm Tự Hóa' : 'Ly Tâm Tự Hóa';
    let label: string;
    if (st.kind === 'huong_tam') {
      const oppPalace =
        allPalaces && allPalaces.length >= 12
          ? findPalaceByBranch(allPalaces, getXungChieuIndex(st.branchIndex))
          : undefined;
      const oppStem = oppPalace ? derivePalaceStemVi(oppPalace.branchIndex, bacPhaiContext, spine) : undefined;
      const oppCanChi = oppPalace ? (oppStem ? `${oppStem} ${oppPalace.branchVi}` : oppPalace.branchVi) : undefined;
      const oppName = oppPalace?.palaceName ?? st.sourcePalaceName ?? 'đối cung';
      label = `${st.palaceName} có ${st.starName} ${kLabel} ${hoaShort} — từ đối cung ${oppName}${oppCanChi ? ` (${oppCanChi})` : ''} phi Hóa ${hoaShort} nhập ${st.palaceName}`;
    } else {
      label = `${st.palaceName} có ${st.starName} ${kLabel} ${hoaShort}`;
    }
    if (
      !hasAlreadyEmittedTuHoa(label, chapterLedger) &&
      !flightBits.some((b) => b.includes(st.starName!) && b.includes(hoaShort))
    ) {
      flightBits.push(label);
    }
  }

  // Liên Hoàn Phi Tinh focus hooks: Phản Cung/Hồi Đầu Kỵ -> Chuyển Kỵ -> Tự Hóa Phá/Tụ
  const loopHit = lienHoan.kyLoopHits.find((h) => focusBranches.has(h.fromBranchIndex));
  if (loopHit) {
    flightBits.push(loopHit.summaryVi);
  } else {
    const focusBranch = palaces.find((p) => p.palaceName !== 'Tật Ách')?.branchIndex;
    const chuyenHit = focusBranch !== undefined ? lienHoan.chuyenKyByBranch[focusBranch] : undefined;
    if (chuyenHit && !flightBits.some((b) => b.includes(chuyenHit.toPalaceName) && b.includes('Chuyển Kỵ'))) {
      flightBits.push(chuyenHit.summaryVi);
    }
  }
  const primaryBranches = palaces.filter((p) => p.palaceName !== 'Tật Ách').map((p) => p.branchIndex);
  for (const bIdx of primaryBranches) {
    const phaTuHits = (lienHoan.tuHoaPhaTuByBranch[bIdx] ?? []).filter(
      (h) => h.kind === 'tu_hoa_pha_loc' || h.kind === 'song_tu_hoa' || h.kind === 'tu_hoa_xuat_ky',
    );
    for (const phaTuHit of phaTuHits) {
      if (
        !hasAlreadyEmittedTuHoa(phaTuHit.summaryVi, chapterLedger) &&
        !flightBits.some((b) =>
          (phaTuHit.kind === 'tu_hoa_pha_loc' && b.includes('Tự Hóa Phá Lộc')) ||
          (phaTuHit.kind === 'song_tu_hoa' && b.includes('Song Tự Hóa')) ||
          (phaTuHit.kind === 'tu_hoa_xuat_ky' && b.includes('Tự Hóa Xuất Kỵ')),
        )
      ) {
        flightBits.push(phaTuHit.summaryVi);
      }
    }
  }

  if (flightBits.length > 0) {
    parts.push(`Trên trục Phi Cung Tứ Hóa, ${flightBits.slice(0, 3).join('; đồng thời ')}`);
  }
  if (parts.length === 0) return undefined;
  return ensureSentence(parts.join('. '));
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
  readonly siloRules?: readonly SiloMatchedRuleInput[] | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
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
    siloRules: rawSiloRules,
    bacPhaiContext,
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
      silo,
    });

  const chapterLedger = createClauseLedger();

  const tuviRules =
    silo === 'nam-phai'
      ? sortRulesByPriority(
          packet.matchedRules.filter((r) => r.system === 'tuvi-nam-phai'),
          primaryPalaceNames,
        )
      : [];

  // Strictly isolated non-Nam-Phái rules (or VM-ZZ60 Trung Châu Tinh Hệ under nam-phai, capped <= 5 wire rules)
  const activeSiloRules: readonly SiloMatchedRuleInput[] =
    id !== 'tat-ach' && Array.isArray(rawSiloRules)
      ? rawSiloRules
          .filter((r) => {
            if (r.domain === 'tat_ach' || r.silo !== silo) return false;
            if (silo === 'nam-phai') return r.ruleId.startsWith('KBR-ZZ60-');
            return true;
          })
          .slice(0, silo === 'bac-phai-phi-tinh' ? 4 : 5)
      : [];

  const rawBaziBlock = buildBaziBlockFromPacket(packet, domainId, spine, targetYear);
  const baziBlock =
    silo !== 'nam-phai'
      ? applySiloDirectionToBaziBlock(rawBaziBlock, silo, activeSiloRules, domainId, {
          palaces,
          spine,
          bacPhaiContext,
        })
      : rawBaziBlock;

  // Keep provenance lean & clean (citations belong HERE, never cluttering body prose!)
  const stageOrAge = spine.nominalAge ?? spine.lifeStage;
  const provenanceRules: ProvenanceRuleItemV2[] =
    silo === 'nam-phai'
      ? [
          ...tuviRules.map((r) => {
            const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
            const resolvedMeaning = resolveRuleBranchAndConditionals(
              stripRepeatedDisclaimers(r.meaningVi),
              r,
              allPalaces,
              borrowed,
              stageOrAge,
            );
            const resolvedCue = r.practicalCueVi
              ? calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.practicalCueVi), r.palace, stageOrAge)
              : undefined;
            return {
              ruleId: r.ruleId,
              section: r.section,
              sourceId: r.sourceId,
              sourceLabelVi: stripInternalCorpusMarkers(r.sourceLabelVi),
              palace: r.palace,
              term: r.term,
              placementVi: stripInternalCorpusMarkers(r.placementVi),
              meaningVi: resolvedMeaning,
              ...(resolvedCue ? { practicalCueVi: resolvedCue } : {}),
              flipConditionVi: trimClauseToWordBudget(r.flipConditionVi, 45),
              direction: r.direction,
              ...(borrowed ? { isBorrowed: true } : {}),
            };
          }),
          ...activeSiloRules.map((r) => ({
            ruleId: r.ruleId,
            section: r.section,
            sourceId: r.ruleId,
            sourceLabelVi: stripInternalCorpusMarkers(r.classicalSourceVi),
            palace: r.palace,
            term: stripInternalCorpusMarkers(r.term),
            placementVi: trimClauseToWordBudget(stripInternalCorpusMarkers(r.placementVi), 24),
            meaningVi: trimClauseToWordBudget(
              calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.claimVi), r.palace, stageOrAge),
              36,
            ),
            ...(r.actionableAdviceVi
              ? {
                  practicalCueVi: trimClauseToWordBudget(
                    calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.actionableAdviceVi), r.palace, stageOrAge),
                    26,
                  ),
                }
              : {}),
            flipConditionVi: trimClauseToWordBudget(stripInternalCorpusMarkers(r.flipConditionVi), 28),
            direction: mapSiloPolarityToDirection(r.polarity),
          })),
        ]
      : activeSiloRules.map((r) => {
          const isBacPhai = silo === 'bac-phai-phi-tinh';
          const formattedClaim =
            formatSiloRuleSentence(r, stageOrAge, { allPalaces, bacPhaiContext, spine }) ||
            calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.claimVi), r.palace, stageOrAge);
          const cleanMeaning = trimClauseToWordBudget(formattedClaim, isBacPhai ? 28 : 36);
          const cleanCue = r.actionableAdviceVi
            ? trimClauseToWordBudget(
                calibratePalaceAndAgeCue(stripRepeatedDisclaimers(r.actionableAdviceVi), r.palace, stageOrAge),
                isBacPhai ? 20 : 26,
              )
            : undefined;
          return {
            ruleId: r.ruleId,
            section: r.section,
            sourceId: r.ruleId,
            sourceLabelVi: stripInternalCorpusMarkers(r.classicalSourceVi),
            palace: r.palace,
            term: stripInternalCorpusMarkers(r.term),
            placementVi: trimClauseToWordBudget(
              localizeRawBrightnessInProse(stripInternalCorpusMarkers(r.placementVi)),
              isBacPhai ? 18 : 24,
            ),
            meaningVi: cleanMeaning,
            ...(cleanCue ? { practicalCueVi: cleanCue } : {}),
            flipConditionVi: trimClauseToWordBudget(stripInternalCorpusMarkers(r.flipConditionVi), isBacPhai ? 18 : 28),
            direction: mapSiloPolarityToDirection(r.polarity),
          };
        });

  const cleanExcerpts: SourceExcerpt[] = (
    silo === 'nam-phai'
      ? supportingExcerpts
      : supportingExcerpts.filter(
          (ex) =>
            ex.system === 'bazi-zbzq' &&
            !/Tân Biên|\bTB-/i.test(`${ex.sourceLabelVi} ${ex.locatorVi} ${ex.excerptVi}`),
        )
  )
    .slice(0, 2)
    .map((ex) => ({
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
    allPalaces,
    primaryPalaceNames,
    tuviRules,
    baziBlock,
    silo,
    targetYear,
    lifeStage: spine.lifeStage,
    nominalAge: spine.nominalAge,
    chapterLedger,
    spine,
    ...(activeSiloRules.length > 0 ? { siloRules: activeSiloRules } : {}),
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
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
  const trimForVeryLongBazi = baziWords > 175;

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
    silo,
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
  });
  const coreBudget =
    silo === 'bac-phai-phi-tinh'
      ? (domainId === 'tai-dien' ? 116 : domainId === 'ban-than' ? 104 : 88)
      : domainId === 'tai-dien'
        ? 134
        : domainId === 'ban-than'
          ? (trimForVeryLongBazi ? 106 : 114)
          : domainId === 'theo-nam'
            ? 92
            : 96;
  const trimCorePreservingAnchors = (rawBody: string, budget: number): string => {
    const sents = rawBody.split(/(?<=[.!?])\s+/).map((s) => ensureSentence(s)).filter(Boolean);
    const mustKeep = new Set<number>([0]);
    for (let i = 1; i < sents.length; i++) {
      const s = sents[i]!;
      if (
        (domainId === 'tai-dien' && /Điền Trạch/i.test(s)) ||
        (domainId === 'ban-than' && /Thân cư|Cung Thân/i.test(s)) ||
        /Thái Vi Phú|Cốt Tủy Phú|Chư Tinh Vấn Đáp Luận|lập cách|hội cách|hợp cách|thành cách|mang cách|cách cục|nữ mệnh/i.test(s)
      ) {
        mustKeep.add(i);
      }
    }
    const chosen = new Set<number>(mustKeep);
    let words = 0;
    for (const idx of chosen) words += countWordsVi(sents[idx]!);
    for (let i = 1; i < sents.length; i++) {
      if (chosen.has(i)) continue;
      const w = countWordsVi(sents[i]!);
      if (words + w > budget) break;
      chosen.add(i);
      words += w;
    }
    return [...chosen].sort((a, b) => a - b).map((i) => sents[i]!).join(' ');
  };
  const coreSection: ChapterSubSectionV2 = trimForLongBazi
    ? {
        ...coreSectionRaw,
        bodyVi: trimCorePreservingAnchors(coreSectionRaw.bodyVi, coreBudget),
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
    targetYear,
    ...(activeSiloRules.length > 0 ? { siloRules: activeSiloRules } : {}),
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
  });
  const interactionsSection: ChapterSubSectionV2 = trimForLongBazi
    ? {
        ...interactionsSectionRaw,
        bodyVi: trimInteractionsPreservingAnchors(
          interactionsSectionRaw.bodyVi.split(/(?<=[.!?])\s+/),
          silo === 'bac-phai-phi-tinh'
            ? (domainId === 'tai-dien' ? 106 : 96)
            : trimForVeryLongBazi && domainId === 'ban-than'
              ? 118
              : (domainId === 'tai-dien' ? 132 : 124),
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
    silo,
    chapterLedger,
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
  });
  const timingSection: ChapterSubSectionV2 = trimForLongBazi
    ? {
        ...timingSectionRaw,
        bodyVi: domainId === 'theo-nam'
          ? trimTimingPreservingAnchors(
              timingSectionRaw.bodyVi.split(/(?<=[.!?])\s+/),
              silo === 'bac-phai-phi-tinh' ? 195 : 215,
            )
          : trimSentenceListToWordBudget(
              timingSectionRaw.bodyVi.split(/(?<=[.!?])\s+/),
              silo === 'bac-phai-phi-tinh' ? 96 : 92,
            ),
      }
    : timingSectionRaw;

  let sections: readonly ChapterSubSectionV2[] = [
    coreSection,
    interactionsSection,
    timingSection,
  ];

  const initialSectionsText = sections
    .flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])])
    .join('\n');

  const { practicalImplicationVi, guidanceBulletsVi, groundingSentenceVi } = buildPracticalAndGuidance({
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
    sectionsText: initialSectionsText,
    ...(activeSiloRules.length > 0 ? { siloRules: activeSiloRules } : {}),
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
  });

  // Strict Advice-Star Grounding post-check (Gen-4 P1-4):
  // Ensure EVERY star cited in `guidanceBulletsVi` is explicitly introduced in `sections`!
  const extraGroundingParts: string[] = [];
  if (groundingSentenceVi) {
    extraGroundingParts.push(groundingSentenceVi);
  }
  const combinedCheckText = `${initialSectionsText}\n${extraGroundingParts.join(' ')}`;
  const primaryForGround = palaces[0];
  const unintroducedInBullets: string[] = [];
  for (const bullet of guidanceBulletsVi) {
    for (const st of findMentionedStarsInText(bullet)) {
      if (
        !isStarIntroducedInSections(st, combinedCheckText) &&
        !unintroducedInBullets.includes(st)
      ) {
        unintroducedInBullets.push(st);
      }
    }
  }
  if (unintroducedInBullets.length > 0) {
    const placements = unintroducedInBullets.map((st) =>
      describeFrictionStarPlacement(st, primaryForGround, allPalaces, spine, silo, bacPhaiContext),
    );
    extraGroundingParts.push(
      ensureSentence(`Bổ sung điểm sao đáng lưu ý trên trục: ${joinListVi(placements)}`),
    );
  }
  if (extraGroundingParts.length > 0) {
    const updatedInteractions: ChapterSubSectionV2 = {
      ...interactionsSection,
      bodyVi: `${interactionsSection.bodyVi} ${extraGroundingParts.join(' ')}`.trim(),
    };
    sections = [coreSection, updatedInteractions, timingSection];
  }

  if (silo === 'bac-phai-phi-tinh') {
    sections = deduplicateBacPhaiTuHoaAcrossSections(leadParagraphVi, sections);
  }

  const hasStructuralFallback = palaces.length > 0 || silo !== 'nam-phai';
  const abstentionVi =
    tuviRules.length === 0 && !baziBlock && !hasStructuralFallback
      ? sanitizeConsumerProse(
          packet.uncertainty.abstentionReasonVi ??
            `Chưa đủ dữ kiện để tổng hợp ${titleVi} ở lá số này.`,
        )
      : undefined;

  let finalLeadParagraphVi = leadParagraphVi;
  let finalPracticalImplicationVi = practicalImplicationVi;
  let finalGuidanceBulletsVi: readonly string[] = guidanceBulletsVi;
  let activeBaziBlock = baziBlock;
  let wordCount = computeChapterWordCount({
    leadParagraphVi: finalLeadParagraphVi,
    sections,
    baziBlock: activeBaziBlock,
    practicalImplicationVi: finalPracticalImplicationVi,
    guidanceBulletsVi: finalGuidanceBulletsVi,
    abstentionVi,
  });

  // Strict ceiling guard (~520–555w for Nam Phái/Toàn Thư, tighter pre-enrichment ~445–470w for Bắc Phái
  // because readingDocumentBuilder injects Bắc Phái Phi Hóa / Lai Nhân Cung blocks downstream).
  // Always guards floor (>= 510w NP/TT so downstream polish never dips below 480w; >= 430w BP pre-enrichment)
  // and NEVER accepts an incomplete clause cut on bullets!
  const isBpChapter = silo === 'bac-phai-phi-tinh';
  const isBpShortDomain = id === 'tinh-cam' || id === 'nghe';
  const isShortDomain = id === 'tinh-cam' || id === 'nghe';
  const minFloorWc = isBpChapter ? (isBpShortDomain ? 455 : 350) : (isShortDomain ? 528 : 515);
  const trimTrigger = isBpChapter
    ? (id === 'theo-nam' ? 395 : isBpShortDomain ? 470 : 365)
    : (isShortDomain ? 550 : id === 'theo-nam' ? 525 : 530);
  const midTrimCutoff = isBpChapter ? (isBpShortDomain ? 475 : 370) : (isShortDomain ? 555 : 530);
  const coreTrimCutoff = isBpChapter ? (isBpShortDomain ? 480 : 375) : (isShortDomain ? 560 : 535);
  const interTrimCutoff = isBpChapter ? (isBpShortDomain ? 485 : 380) : (isShortDomain ? 565 : 540);
  const tightCutoff = isBpChapter
    ? (id === 'theo-nam' ? 400 : isBpShortDomain ? 485 : 375)
    : (isShortDomain ? 560 : 535);
  if (wordCount > trimTrigger) {
    const interSec = sections[1];
    if (interSec?.highlightsVi && interSec.highlightsVi.length > 0) {
      const compactHl = interSec.highlightsVi.map((h) =>
        /Tứ thế|sinh nhập|sinh xuất|khắc nhập|khắc xuất/i.test(h) ? h : trimClauseToWordBudget(h, 16),
      );
      sections = [sections[0]!, { ...interSec, highlightsVi: compactHl }, sections[2]!];
      wordCount = computeChapterWordCount({
        leadParagraphVi: finalLeadParagraphVi,
        sections,
        baziBlock: activeBaziBlock,
        practicalImplicationVi: finalPracticalImplicationVi,
        guidanceBulletsVi: finalGuidanceBulletsVi,
        abstentionVi,
      });
    }
    if (wordCount > trimTrigger && countWordsVi(finalLeadParagraphVi) > 40) {
      const origHasVcd = /Vô Chính Diệu/i.test(finalLeadParagraphVi);
      const origHasBorrowedNote = /không tính như chính tinh cư trực tiếp/i.test(finalLeadParagraphVi);
      const leadSentences = finalLeadParagraphVi.split(/(?<=[.!?])\s+/).filter(Boolean);
      const trimmedLead = trimSentenceListToWordBudget(leadSentences, 40);
      const preservesVcd =
        (!origHasVcd || /Vô Chính Diệu/i.test(trimmedLead)) &&
        (!origHasBorrowedNote || /không tính như chính tinh cư trực tiếp/i.test(trimmedLead));
      if (trimmedLead.length > 44 && preservesVcd) {
        finalLeadParagraphVi = trimmedLead;
        wordCount = computeChapterWordCount({
          leadParagraphVi: finalLeadParagraphVi,
          sections,
          baziBlock: activeBaziBlock,
          practicalImplicationVi: finalPracticalImplicationVi,
          guidanceBulletsVi: finalGuidanceBulletsVi,
          abstentionVi,
        });
      }
    }
    if (wordCount > trimTrigger) {
      finalGuidanceBulletsVi = finalGuidanceBulletsVi.map((b) => {
        const bw = countWordsVi(b);
        if (bw <= 20) return b;
        const origStars = findMentionedStarsInText(b);
        for (const cap of [20, 26, 32]) {
          if (bw <= cap) break;
          const cand = trimClauseToWordBudget(b, cap);
          if (isIncompleteClauseCut(cand)) continue;
          const candStars = findMentionedStarsInText(cand);
          if (origStars.every((st) => candStars.includes(st))) return cand;
        }
        return b;
      });
      wordCount = computeChapterWordCount({
        leadParagraphVi: finalLeadParagraphVi,
        sections,
        baziBlock: activeBaziBlock,
        practicalImplicationVi: finalPracticalImplicationVi,
        guidanceBulletsVi: finalGuidanceBulletsVi,
        abstentionVi,
      });
    }
    if (wordCount > midTrimCutoff && activeBaziBlock) {
      const nextBazi: ChapterBaziBlockV2 = {
        ...activeBaziBlock,
        ...(activeBaziBlock.comparisonSummaryVi
          ? { comparisonSummaryVi: trimClauseToWordBudget(activeBaziBlock.comparisonSummaryVi, isBpChapter && id !== 'tinh-cam' ? 18 : 30) }
          : {}),
        practicalShiftVi: trimClauseToWordBudget(activeBaziBlock.practicalShiftVi, isBpChapter && id !== 'tinh-cam' ? 18 : 26),
        ...(activeBaziBlock.dieuHauNoteVi
          ? {
              dieuHauNoteVi: /Phù Ức|bổ trợ|không triệt tiêu|không đối nghịch|không mâu thuẫn/i.test(
                activeBaziBlock.dieuHauNoteVi,
              )
                ? activeBaziBlock.dieuHauNoteVi
                : trimClauseToWordBudget(activeBaziBlock.dieuHauNoteVi, isBpChapter ? 20 : 28),
            }
          : {}),
      };
      const candWc = computeChapterWordCount({
        leadParagraphVi: finalLeadParagraphVi,
        sections,
        baziBlock: nextBazi,
        practicalImplicationVi: finalPracticalImplicationVi,
        guidanceBulletsVi: finalGuidanceBulletsVi,
        abstentionVi,
      });
      if (candWc >= minFloorWc) {
        activeBaziBlock = nextBazi;
        wordCount = candWc;
      }
    }
    if (wordCount > midTrimCutoff) {
      const interNow = sections[1];
      const targetHlCount = 2;
      if (interNow?.highlightsVi && interNow.highlightsVi.length > targetHlCount) {
        const keptHl = interNow.highlightsVi.slice(0, targetHlCount);
        const candidateSections: readonly ChapterSubSectionV2[] = [
          sections[0]!,
          { ...interNow, highlightsVi: keptHl },
          sections[2]!,
        ];
        const candidateText = candidateSections
          .flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])])
          .join('\n');
        const allBulletStarsStillGrounded = finalGuidanceBulletsVi.every((b) =>
          findMentionedStarsInText(b).every((st) => isStarIntroducedInSections(st, candidateText)),
        );
        const candidateWc = computeChapterWordCount({
          leadParagraphVi: finalLeadParagraphVi,
          sections: candidateSections,
          baziBlock: activeBaziBlock,
          practicalImplicationVi: finalPracticalImplicationVi,
          guidanceBulletsVi: finalGuidanceBulletsVi,
          abstentionVi,
        });
        if (allBulletStarsStillGrounded && candidateWc >= minFloorWc) {
          sections = candidateSections;
          wordCount = candidateWc;
        }
      }
    }
    for (let pass = 0; pass < 3 && wordCount > coreTrimCutoff; pass++) {
      const coreNow = sections[0];
      if (!coreNow) break;
      const cSents = coreNow.bodyVi.split(/(?<=[.!?])\s+/).filter(Boolean);
      const coreAnchorRe =
        id === 'tai-dien'
          ? /Điền Trạch|Vô Chính Diệu|mượn chiếu|Thái Vi Phú|Cốt Tủy Phú|Chư Tinh Vấn Đáp Luận|lập cách|hội cách|hợp cách|thành cách|mang cách|cách cục|Cự Nhật|Cơ Nguyệt|Toàn Hãm|nữ mệnh/i
          : id === 'ban-than'
            ? /Thân cư|Cung Thân|Phúc Đức|Thái Vi Phú|Cốt Tủy Phú|Chư Tinh Vấn Đáp Luận|lập cách|hội cách|hợp cách|thành cách|mang cách|cách cục|Cự Nhật|Cơ Nguyệt|Toàn Hãm|nữ mệnh/i
            : /Điền Trạch|Thân cư|Cung Thân|Thái Vi Phú|Cốt Tủy Phú|Chư Tinh Vấn Đáp Luận|lập cách|hội cách|hợp cách|thành cách|mang cách|cách cục|Cự Nhật|Cơ Nguyệt|Toàn Hãm|nữ mệnh/i;
      let dropIdx = -1;
      for (let ci = cSents.length - 1; ci >= 1; ci--) {
        if (!coreAnchorRe.test(cSents[ci]!)) {
          dropIdx = ci;
          break;
        }
      }
      if (dropIdx < 1) break;
      const reduced = cSents.filter((_, idx) => idx !== dropIdx);
      const candidateSections: readonly ChapterSubSectionV2[] = [
        { ...coreNow, bodyVi: reduced.join(' ') },
        sections[1]!,
        sections[2]!,
      ];
      const candidateText = candidateSections
        .flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])])
        .join('\n');
      const allBulletStarsStillGrounded = finalGuidanceBulletsVi.every((b) =>
        findMentionedStarsInText(b).every((st) => isStarIntroducedInSections(st, candidateText)),
      );
      const candidateWc = computeChapterWordCount({
        leadParagraphVi: finalLeadParagraphVi,
        sections: candidateSections,
        baziBlock: activeBaziBlock,
        practicalImplicationVi: finalPracticalImplicationVi,
        guidanceBulletsVi: finalGuidanceBulletsVi,
        abstentionVi,
      });
      if (allBulletStarsStillGrounded && candidateWc >= minFloorWc) {
        sections = candidateSections;
        wordCount = candidateWc;
      } else {
        break;
      }
    }
    for (let pass = 0; pass < 3 && wordCount > interTrimCutoff; pass++) {
      const interNow2 = sections[1];
      if (!interNow2) break;
      const iSents = interNow2.bodyVi.split(/(?<=[.!?])\s+/).filter(Boolean);
      let dropI = -1;
      for (let ii = iSents.length - 1; ii >= 1; ii--) {
        const s = iSents[ii]!;
        if (!/tam hợp|Nếu\s+|nếu\s+|Ngay tại\s+|Khoa giải|Song Lộc/i.test(s)) {
          dropI = ii;
          break;
        }
      }
      if (dropI < 1) break;
      const reducedI = iSents.filter((_, idx) => idx !== dropI);
      const candidateSections: readonly ChapterSubSectionV2[] = [
        sections[0]!,
        { ...interNow2, bodyVi: reducedI.join(' ') },
        sections[2]!,
      ];
      const candidateText = candidateSections
        .flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])])
        .join('\n');
      const allBulletStarsStillGrounded = finalGuidanceBulletsVi.every((b) =>
        findMentionedStarsInText(b).every((st) => isStarIntroducedInSections(st, candidateText)),
      );
      const candidateWc = computeChapterWordCount({
        leadParagraphVi: finalLeadParagraphVi,
        sections: candidateSections,
        baziBlock: activeBaziBlock,
        practicalImplicationVi: finalPracticalImplicationVi,
        guidanceBulletsVi: finalGuidanceBulletsVi,
        abstentionVi,
      });
      if (allBulletStarsStillGrounded && candidateWc >= minFloorWc) {
        sections = candidateSections;
        wordCount = candidateWc;
      } else {
        break;
      }
    }
    if (wordCount > tightCutoff) {
      const interNow3 = sections[1];
      if (interNow3?.highlightsVi && interNow3.highlightsVi.length > 0) {
        const tighterHl = interNow3.highlightsVi.map((h) => {
          if (/Tứ thế|sinh nhập|sinh xuất|khắc nhập|khắc xuất/i.test(h)) return h;
          const compactLn = h.replace(
            /^(Trục Lưu Niên \d+[^:]*:)\s*Năm \d+\s*\([^)]+\),\s*/i,
            '$1 ',
          );
          return trimClauseToWordBudget(compactLn, 14);
        });
        const candidateSections: readonly ChapterSubSectionV2[] = [
          sections[0]!,
          { ...interNow3, highlightsVi: tighterHl },
          sections[2]!,
        ];
        const candidateText = candidateSections
          .flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])])
          .join('\n');
        const candidateWc = computeChapterWordCount({
          leadParagraphVi: finalLeadParagraphVi,
          sections: candidateSections,
          baziBlock: activeBaziBlock,
          practicalImplicationVi: finalPracticalImplicationVi,
          guidanceBulletsVi: finalGuidanceBulletsVi,
          abstentionVi,
        });
        if (
          candidateWc >= minFloorWc &&
          finalGuidanceBulletsVi.every((b) =>
            findMentionedStarsInText(b).every((st) => isStarIntroducedInSections(st, candidateText)),
          )
        ) {
          sections = candidateSections;
          wordCount = candidateWc;
        }
      }
    }
    if (wordCount > tightCutoff && countWordsVi(finalLeadParagraphVi) > 36) {
      const origLeadWc = countWordsVi(finalLeadParagraphVi);
      const origHasVcd = /Vô Chính Diệu/i.test(finalLeadParagraphVi);
      const origHasBorrowedNote = /không tính như chính tinh cư trực tiếp/i.test(finalLeadParagraphVi);
      const leadCap = wordCount > 620 ? 34 : 42;
      if (origLeadWc > leadCap) {
        const candLead = trimClauseToWordBudget(finalLeadParagraphVi, leadCap);
        const preservesVcd =
          (!origHasVcd || /Vô Chính Diệu/i.test(candLead)) &&
          (!origHasBorrowedNote || /không tính như chính tinh cư trực tiếp/i.test(candLead));
        const candLeadWc = computeChapterWordCount({
          leadParagraphVi: candLead,
          sections,
          baziBlock: activeBaziBlock,
          practicalImplicationVi: finalPracticalImplicationVi,
          guidanceBulletsVi: finalGuidanceBulletsVi,
          abstentionVi,
        });
        if (
          candLead.length > 40 &&
          preservesVcd &&
          candLeadWc >= minFloorWc &&
          !isIncompleteClauseCut(candLead)
        ) {
          finalLeadParagraphVi = candLead;
          wordCount = candLeadWc;
        }
      }
    }
    if (wordCount > tightCutoff && countWordsVi(finalPracticalImplicationVi) > (isBpChapter && id !== 'tinh-cam' ? 16 : 22)) {
      const origPracStars = findMentionedStarsInText(finalPracticalImplicationVi);
      const candPrac = trimClauseToWordBudget(finalPracticalImplicationVi, isBpChapter && id !== 'tinh-cam' ? 16 : 20);
      const candPracWc = computeChapterWordCount({
        leadParagraphVi: finalLeadParagraphVi,
        sections,
        baziBlock: activeBaziBlock,
        practicalImplicationVi: candPrac,
        guidanceBulletsVi: finalGuidanceBulletsVi,
        abstentionVi,
      });
      if (
        candPracWc >= minFloorWc &&
        !isIncompleteClauseCut(candPrac) &&
        origPracStars.every((st) => findMentionedStarsInText(candPrac).includes(st))
      ) {
        finalPracticalImplicationVi = candPrac;
        wordCount = candPracWc;
      }
    }
    // Safe Bát Tự summary compaction: Ch 2–4 (all schools), plus BP Ch 1 / Ch 6 while strictly preserving Phù Ức & Đại Vận parity!
    if (
      wordCount > tightCutoff &&
      activeBaziBlock &&
      ((id !== 'ban-than' && id !== 'theo-nam' && countWordsVi(activeBaziBlock.summaryVi) > 46) ||
        (isBpChapter && (id === 'ban-than' || id === 'theo-nam') && countWordsVi(activeBaziBlock.summaryVi) > 58))
    ) {
      const sents = activeBaziBlock.summaryVi.split(/(?<=[.!?])\s+/).filter(Boolean);
      const protectedRe =
        id === 'ban-than'
          ? /Dụng Thần|Hỷ Thần|Kỵ Thần/i
          : id === 'theo-nam'
            ? /Đại Vận|Lưu Niên/i
            : /$^/;
      let compactSummary = trimClauseToWordBudget(
        activeBaziBlock.summaryVi,
        isBpChapter ? 36 : wordCount > 610 ? 38 : 46,
      );
      if (id === 'ban-than' || id === 'theo-nam') {
        const mustKeep = sents.filter((s) => protectedRe.test(s));
        const rest = sents.filter((s) => !protectedRe.test(s));
        if (mustKeep.length > 0) {
          const leadKeep = rest.length > 0 ? trimClauseToWordBudget(rest[0]!, 24) : '';
          compactSummary = ensureSentence([leadKeep, ...mustKeep].filter(Boolean).join(' '));
        }
      }
      if (!isIncompleteClauseCut(compactSummary) && countWordsVi(compactSummary) < countWordsVi(activeBaziBlock.summaryVi)) {
        const candBazi: ChapterBaziBlockV2 = {
          ...activeBaziBlock,
          summaryVi: compactSummary,
        };
        const candWc = computeChapterWordCount({
          leadParagraphVi: finalLeadParagraphVi,
          sections,
          baziBlock: candBazi,
          practicalImplicationVi: finalPracticalImplicationVi,
          guidanceBulletsVi: finalGuidanceBulletsVi,
          abstentionVi,
        });
        if (candWc >= minFloorWc) {
          activeBaziBlock = candBazi;
          wordCount = candWc;
        }
      }
    }
  }

  const finalizeSiloText = (s: string): string => {
    let out = s;
    if (silo === 'toan-thu') out = localizeRawBrightnessInProse(out, 'toan-thu');
    if (silo === 'bac-phai-phi-tinh') out = out.replace(/\bphi\s+Liêm\s+Trinh\b/g, 'phi hóa Liêm Trinh');
    return out;
  };
  const finalSections = sections.map((sec) => ({
    ...sec,
    headingVi: finalizeSiloText(sec.headingVi),
    bodyVi: splitIntoReadableParagraphs(finalizeSiloText(sec.bodyVi), 85),
    ...(sec.highlightsVi ? { highlightsVi: sec.highlightsVi.map(finalizeSiloText) } : {}),
  }));
  const finalBaziBlock = activeBaziBlock
    ? {
        ...activeBaziBlock,
        summaryVi: splitIntoReadableParagraphs(activeBaziBlock.summaryVi, 85),
      }
    : undefined;
  const finalLeadClean = finalizeSiloText(finalLeadParagraphVi);
  const finalPracticalClean = finalizeSiloText(finalPracticalImplicationVi);
  const finalGuidanceClean = finalGuidanceBulletsVi.map(finalizeSiloText);

  return {
    id,
    titleVi,
    topic: packet.topic,
    hasTuViRules: provenanceRules.length > 0,
    hasBaziCrossCheck: Boolean(finalBaziBlock),
    leadParagraphVi: finalLeadClean,
    sections: finalSections,
    practicalImplicationVi: finalPracticalClean,
    guidanceBulletsVi: finalGuidanceClean,
    ...(finalBaziBlock ? { baziBlock: finalBaziBlock } : {}),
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

const SEASONAL_RHYTHM_BAC_PHAI_VI: Readonly<Record<string, string>> = {
  Xuân: 'Theo tiết khí mùa Xuân hành Mộc, nếp sinh hoạt Bắc Phái ưu tiên khởi động sớm nhẹ nhàng, giữ nhịp ăn ngủ điều độ để nguồn năng lượng không tản mạn vì tăng tốc vội.',
  Hạ: 'Trong mùa Hạ hành Hỏa dễ hao tổn sức bền, nhịp điều tiết sinh hoạt nên tách rõ chặng làm việc tập trung với khoảng nghỉ trưa mát dịu và giảm bớt việc dồn vào cuối chiều.',
  Thu: 'Nương theo tiết Thu hành Kim thu liễm, thói quen hằng ngày thuận cho việc thu gọn đầu việc đa nhiệm, giữ nhịp thở thong thả và đóng lịch làm việc đúng giờ.',
  Đông: 'Vào mùa Đông hành Thủy tàng trữ, trục sinh hoạt văn hóa chú trọng giữ ấm môi trường nghỉ ngơi, tiết chế thức khuya và ưu tiên phục hồi tĩnh lặng về tối.',
};

const TAT_ACH_STAR_PACING_VI: Readonly<Record<string, string>> = {
  'Thiên Cơ': 'lịch suy tư và xử lý thông tin liên tục dễ làm đầu óc khó hạ nhịp về cuối buổi tối; nên dành khoảng lặng không màn hình trước giờ ngủ',
  'Thái Âm': 'nhịp sống nhạy với ánh sáng, giấc ngủ và cảm xúc cuối ngày; không gian nghỉ yên tĩnh và giờ ngủ cố định giúp giữ độ bền lâu dài',
  'Liêm Trinh': 'cường độ tập trung cao dễ đẩy lịch làm việc kéo dài quá ngưỡng; cần điểm ngắt dứt khoát giữa giờ làm và giờ nghỉ',
  'Tham Lang': 'lịch giao tế phong phú và nhiều việc xen chồng dễ khiến giờ giấc ăn ngủ thất thường; giữ nếp sinh hoạt có khung giờ giúp bảo toàn sức bền',
  'Thiên Lương': 'thói quen tự gánh trách nhiệm âm thầm dễ tích lũy mệt mỏi kéo dài; nên san sẻ lịch việc và đặt quãng nghỉ chủ động mỗi tuần',
  'Thái Dương': 'xu hướng dồn nhiệt huyết ra bên ngoài suốt ngày dài dễ hụt sức vào cuối chặng; cần xen quãng hạ nhịp đều giữa ngày',
  'Vũ Khúc': 'tác phong làm việc cương nghị, ít kêu ca dễ khiến lịch trình căng thẳng kéo dài; nên đặt lịch vận động xả áp đều đặn',
  'Thiên Đồng': 'nhịp sinh hoạt dễ chịu ảnh hưởng bởi tâm trạng và môi trường xung quanh; giữ thói quen vận động nhẹ giúp duy trì sự hứng khởi',
  'Tử Vi': 'tinh thần tự chủ cao dễ ôm nhiều đầu việc cùng lúc; phân quyền gọn và giữ giấc ngủ sâu giúp bảo toàn độ minh mẫn',
  'Thiên Phủ': 'nếp sống ưa sự đều đặn và ổn định; duy trì chế độ ăn ngủ đúng bữa tạo nền tảng sức bền rất chắc',
  'Cự Môn': 'thói quen suy xét kỹ và tranh luận nhiều dễ làm căng nhịp sinh hoạt; cần khoảng nghỉ nhẹ để thả lỏng tinh thần cuối ngày',
  'Thiên Tướng': 'tính chu toàn và giữ hình ảnh dễ kéo lịch trình kín đặc; nên chừa sẵn khoảng trống phục hồi giữa các đợt bận rộn',
  'Thất Sát': 'tốc độ hành động dứt khoát và cường độ cao đòi hỏi kỷ luật nghỉ bù rõ ràng sau mỗi giai đoạn tăng tốc',
  'Phá Quân': 'nhịp sống dễ biến động mạnh theo từng đợt đổi hướng; giữ một vài thói quen neo cố định mỗi ngày giúp giảm hụt hơi',
};

const LIFE_STAGE_PACING_VI: Readonly<Record<LifeStageId, string>> = {
  youth: 'Ở chặng tuổi trẻ đang dồn sức học tập và trải nghiệm, điểm dễ lơ là nhất là nợ ngủ và lịch sinh hoạt thất thường về đêm',
  building: 'Ở giai đoạn xây dựng sự nghiệp cường độ cao, lịch làm việc dày đặc dễ bào mòn sức bền nếu thiếu các khoảng nghỉ ngắn xen giữa tuần',
  consolidating: 'Bước vào chặng trung vận chín muồi, điều phối nhịp làm việc đều đặn và giảm dần các đợt thức khuya đột xuất quan trọng hơn chạy nước rút',
  mature: 'Ở độ tuổi hậu vận, nhịp sống bền bỉ nhất nằm ở sự khoan thai, giấc ngủ sâu, vận động nhẹ đều đặn và tránh dồn áp lực vào cuối ngày',
};

const LIFE_STAGE_PACING_BAC_PHAI_VI: Readonly<Record<LifeStageId, string>> = {
  youth: 'Trên chặng tuổi trẻ đang mở rộng học hỏi, kỷ luật giữ giờ ngủ ổn định giúp bảo toàn năng lượng trước lịch trình dày',
  building: 'Trong chặng lập nghiệp cường độ cao, chủ động xen quãng nghỉ ngắn giữa tuần giúp duy trì độ bền thay vì để lịch bận kéo dài quá ngưỡng',
  consolidating: 'Ở chặng trung vận nhiều trách nhiệm, điều hòa nhịp làm – nghỉ cân đối và hạn chế thức khuya giúp giữ sức bền ổn định',
  mature: 'Bước vào tuổi hậu vận, nếp sống thư thái, vận động nhẹ hằng ngày và giấc ngủ sâu là nền tảng điều tiết động – tĩnh hài hòa',
};

const TAT_ACH_STAR_PACING_BAC_PHAI_VI: Readonly<Record<string, string>> = {
  'Thiên Cơ': 'nhịp tư duy xoay nhanh dễ kéo giờ nghỉ muộn; nên khép việc sớm để đầu óc thư thả trước khi ngủ',
  'Thái Âm': 'nhịp sống nhạy với không gian tĩnh lặng về tối; giữ phòng ngủ êm dịu và giờ nghỉ cố định giúp duy trì sức bền lâu dài',
  'Liêm Trinh': 'nhịp tập trung dồn lực dễ đẩy lịch sinh hoạt căng quá mức; cần tự đặt điểm dừng dứt khoát giữa chặng làm và chặng nghỉ',
  'Tham Lang': 'nhịp giao tế rộng và nhiều mối bận tâm dễ làm lệch giờ ăn ngủ; giữ vài mốc sinh hoạt cố định trong ngày là điểm tựa bền nhất',
  'Thiên Lương': 'thói quen tự gánh việc âm thầm dễ tích mệt kéo dài; nên chia sẻ lịch làm việc và chừa khoảng nghỉ giữa tuần',
  'Thái Dương': 'nhịp hoạt động hướng ngoại cả ngày dễ hụt sức về cuối chiều; xen quãng nghỉ ngắn giữa trưa giúp giữ đều phong độ',
  'Vũ Khúc': 'tác phong dứt khoát và chịu tải cao dễ kéo dài sự căng thẳng; duy trì vận động nhẹ hằng ngày giúp xả áp đều đặn',
  'Thiên Đồng': 'nhịp sinh hoạt ăn theo tâm trạng và môi trường; giữ thói quen đi bộ nhẹ và giờ ngủ đều giúp tinh thần khoan khoái',
  'Tử Vi': 'tinh thần tự chủ dễ ôm nhiều việc một lúc; phân bớt phần việc phụ và giữ giấc ngủ sâu giúp giữ sáng suốt',
  'Thiên Phủ': 'nếp sống hợp sự điều độ ổn định; ăn ngủ đúng bữa tạo nền sức bền vững vàng qua nhiều chặng vận',
  'Cự Môn': 'thói quen suy xét kỹ dễ kéo nặng tâm trí cuối ngày; nên dành khoảng lặng thư giãn nhẹ sau giờ làm',
  'Thiên Tướng': 'tính chu toàn dễ khiến lịch trình kín đặc; chừa khoảng trống phục hồi giữa các đợt bận rộn giúp giữ nhịp êm',
  'Thất Sát': 'cường độ hành động cao đòi hỏi kỷ luật nghỉ bù rõ ràng sau mỗi chặng nước rút',
  'Phá Quân': 'nhịp sinh hoạt hay đổi theo biến chuyển hoàn cảnh; giữ cố định giờ ngủ và bữa chính giúp tránh hụt hơi',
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
  const season = chartMeta?.lunarSeasonVi;
  const primaryStarName = palace && !palace.voChinhDieu ? palace.majorStars[0]?.name : undefined;
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const starPacing = primaryStarName
    ? (isBacPhai ? TAT_ACH_STAR_PACING_BAC_PHAI_VI[primaryStarName] : TAT_ACH_STAR_PACING_VI[primaryStarName])
    : undefined;
  const dieuHauStems = dieuHau?.primaryStemsVi.slice(0, 3) ?? [];

  const tatSeedInput = `${palace?.branchIndex ?? 0}|${palace?.branchVi ?? ''}|${season ?? ''}|${primaryStarName ?? ''}|${chartMeta?.napAmVi ?? ''}|${timing?.nominalAge ?? ''}|${silo}`;
  let tatBoundarySeed = 2166136261;
  for (let i = 0; i < tatSeedInput.length; i++) {
    tatBoundarySeed ^= tatSeedInput.charCodeAt(i);
    tatBoundarySeed = Math.imul(tatBoundarySeed, 16777619) >>> 0;
  }

  const tatLeadNonMedicalBoundaries: readonly string[] = [
    'Nội dung trên chỉ ghi nhận tọa độ an sao trên bàn số theo góc nhìn văn hóa, hoàn toàn tách khỏi đánh giá cơ quan hay tình trạng thể chất.',
    'Ghi nhận này thuần túy phản ánh vị trí an sao trên lá số để tham khảo nhịp sinh hoạt, không mang ý nghĩa nhận định sức khỏe hay cơ thể.',
    'Phần liệt kê sao tại đây giữ đúng ranh giới cổ học trên bàn số, tuyệt đối không suy diễn sang tình trạng thể chất hay cơ quan.',
    'Đây thuần túy là mốc định vị sao theo bố cục lá số nhằm tham khảo nhịp sống, không thay thế hay hàm ý nhận định về thể trạng.',
    'Thông tin an sao trên chỉ phục vụ đối chiếu nhịp sinh hoạt mang tính văn hóa, hoàn toàn không phải đánh giá thể trạng hay y khoa.',
    'Mục này chỉ trình bày vị trí sao theo truyền thống cổ học để tham khảo nếp sống điều độ, không mang tính y khoa hay nhận định cơ thể.',
  ];
  const tatScopeNoteVariants: readonly string[] = [
    DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
    'Lưu ý không mang tính y khoa: Vận Mệnh khóa chặt toàn bộ suy diễn sức khỏe; phần Tật Ách chỉ ghi nhận vị trí an sao và gợi ý nếp sinh hoạt điều độ theo tiết khí văn hóa, không thay thế tư vấn từ bác sĩ chuyên khoa.',
    'Lưu ý không mang tính y khoa: Hệ thống phân rõ cổ học khỏi y học; mục Tật Ách chỉ phản ánh tọa độ sao trên bàn số cùng nhịp nghỉ ngơi theo ngũ hành mùa sinh, mọi vấn đề thể chất cần trao đổi với cơ sở y tế.',
    'Lưu ý không mang tính y khoa: Nội dung Tật Ách giới hạn trong phạm vi văn hóa và thói quen điều tiết sinh hoạt hằng ngày theo vị trí sao và mùa sinh, tuyệt đối không dùng để đánh giá tình trạng cơ thể hay thay thế thăm khám chuyên môn.',
  ];
  const resolvedScopeNote =
    params.culturalScopeNoteVi !== undefined
      ? culturalScopeNoteVi
      : tatScopeNoteVariants[Math.abs(tatBoundarySeed) % tatScopeNoteVariants.length]!;
  const cleanScopeNote = sanitizeConsumerProse(resolvedScopeNote);

  const rawHealthFact =
    describeHealthCulturalFacts(palace, silo) ??
    'Cung Tật Ách được ghi nhận theo đúng vị trí trên lá số; hệ thống giữ nguyên ranh giới tham khảo văn hóa.';
  const variedLeadBoundary =
    tatLeadNonMedicalBoundaries[Math.abs(tatBoundarySeed) % tatLeadNonMedicalBoundaries.length]!;
  // Strip Tuần Trung / Triệt Lộ from rawHealthFact when in bac-phai-phi-tinh
  const rawHealthFactSiloSafe = isBacPhai
    ? rawHealthFact
        .replace(/;\s*có\s+(?:Tuần Trung|Triệt Lộ)(?:\s+và\s+(?:Tuần Trung|Triệt Lộ))?/gi, '')
        .replace(/\(\s*(?:Tuần Trung|Triệt Lộ)[^)]*\)/gi, '')
    : rawHealthFact;
  const factual = sanitizeConsumerProse(
    rawHealthFactSiloSafe.replace(
      /Đây chỉ là vị trí (?:và tên sao|sao|dữ kiện) trên lá số, không phải nhận định về cơ quan hay thể trạng\.?/i,
      variedLeadBoundary,
    ),
  );
  const marks = !isBacPhai && palace
    ? [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean)
    : [];
  const markDetail = marks.length > 0
    ? ` Bản cung có ${marks.join(' và ')} án ngữ trên bàn số.`
    : '';
  const siloNote =
    silo === 'toan-thu'
      ? ' Bố cục chính tinh và độ sáng tại đây được đối chiếu theo chuẩn an sao Toàn Thư để tham khảo nếp sinh hoạt điều độ.'
      : isBacPhai
        ? ' Phần này đối chiếu đúng hệ sao Phi Tinh của Bắc Phái để gợi ý nhịp nghỉ ngơi hằng ngày.'
        : '';
  const climateBridge = dieuHau && dieuHauStems.length > 0
    ? ` Đặt vào tiết khí mùa ${season ?? 'sinh'}, phần dưới phối hợp vị trí sao này với nhịp Điều Hậu ưu tiên khí ${joinListVi(dieuHauStems)}.`
    : ` Các gợi ý bên dưới tập trung vào sắp xếp giờ giấc làm việc và khoảng nghỉ phù hợp chặng tuổi hiện tại.`;

  const leadParagraphVi = trimSentenceListToWordBudget(
    [`${factual}${markDetail}${siloNote}`, climateBridge],
    isBacPhai ? 44 : 62,
  );

  const suppliedTatTp =
    !isBacPhai &&
    chapterEvidence?.tamPhuong &&
    palace &&
    chapterEvidence.tamPhuong.focusBranchIndex === palace.branchIndex
      ? chapterEvidence.tamPhuong
      : undefined;
  const tp: ReadingTamPhuongSnapshot | undefined =
    suppliedTatTp ??
    (palace ? buildTamPhuongFromPalaces(palace, allPalaces, palaceAgeByBranch, silo) : undefined);

  const coreSentences: string[] = [];
  if (palace) {
    const localSnap = snapshotFromPalace(palace, palaceAgeByBranch?.[palace.branchIndex], silo);
    const bpCoreAuxNames = isBacPhai
      ? palace.minorStars
          .filter((s) => BAC_PHAI_AUX_STAR_SET.has(s.name.trim()))
          .map((s) => s.name.trim())
      : [];
    const bpCoreAuxTag =
      bpCoreAuxNames.length > 0 ? ` đi cùng ${joinListVi(bpCoreAuxNames)}` : '';
    const schoolCoreIntro =
      silo === 'toan-thu'
        ? `Theo chuẩn an sao Toàn Thư tại ${describeSnapshotBrief(localSnap, true, silo)}`
        : isBacPhai
          ? `Xét trục Bắc Phái Phi Tinh tại ${describeSnapshotBrief(localSnap, true, silo)}${bpCoreAuxTag}`
          : `Xét vị trí an sao tại ${describeSnapshotBrief(localSnap, true, silo)}`;
    if (starPacing) {
      coreSentences.push(
        ensureSentence(`${schoolCoreIntro}, nhịp sinh hoạt đáng chú ý là ${starPacing}`),
      );
    } else {
      coreSentences.push(
        ensureSentence(
          `${schoolCoreIntro}, thế Vô Chính Diệu gợi nhịp sinh hoạt chịu ảnh hưởng rõ từ môi trường và giờ giấc tập thể`,
        ),
      );
    }
    if (tp && !isBacPhai) {
      const axisBits: string[] = [];
      if (tp.opposite) axisBits.push(`đối cung ${describeSnapshotBrief(tp.opposite, false, silo)}`);
      if (tp.triads.length > 0) {
        axisBits.push(`tam hợp ${tp.triads.map((t) => describeSnapshotBrief(t, false, silo)).join(' và ')}`);
      }
      if (axisBits.length > 0) {
        coreSentences.push(
          ensureSentence(`Trục Tam Phương Tứ Chính quanh Tật Ách nối sang ${axisBits.join('; ')}`),
        );
      }
    } else if (tp && isBacPhai && tp.opposite) {
      coreSentences.push(
        ensureSentence(
          `Đối chiếu sang ${describeSnapshotBrief(tp.opposite, false, silo)}, giữ nhịp động – tĩnh đều đặn theo mùa sinh giúp tinh thần nhẹ nhõm hơn`,
        ),
      );
    }
  } else {
    coreSentences.push(
      'Cung Tật Ách cùng trục Tam Phương Tứ Chính (Phụ Mẫu, Huynh Đệ, Điền Trạch) được ghi nhận theo đúng vị trí an sao trên bàn số.',
    );
  }

  const coreSection: ChapterSubSectionV2 = {
    id: 'tat-ach-core',
    kind: 'core',
    headingVi: isBacPhai
      ? 'Tọa độ cung Tật Ách Bắc Phái & Nhịp sinh hoạt'
      : silo === 'toan-thu'
        ? 'Cung Tật Ách Toàn Thư & Nhịp sinh hoạt văn hóa'
        : 'Vị trí cung Tật Ách & Nhịp sinh hoạt văn hóa',
    bodyVi: trimSentenceListToWordBudget(coreSentences, isBacPhai ? 40 : 54),
  };

  const rhythmSentences: string[] = [];
  const rhythmHighlights: string[] = [];
  const seasonMap = isBacPhai ? SEASONAL_RHYTHM_BAC_PHAI_VI : SEASONAL_RHYTHM_VI;
  if (season && seasonMap[season]) {
    rhythmSentences.push(seasonMap[season]!);
    const seasonCue: Readonly<Record<string, string>> = isBacPhai
      ? {
          Xuân: 'Tiết Xuân (hành Mộc): khởi động nhẹ buổi sáng, giữ giờ ngủ đều để không hụt nhịp.',
          Hạ: 'Tiết Hạ (hành Hỏa): chừa quãng nghỉ trưa mát dịu, hạ nhiệt lịch trình cuối chiều.',
          Thu: 'Tiết Thu (hành Kim): gọn bớt đa nhiệm, giữ hơi thở chậm và kết thúc việc đúng giờ.',
          Đông: 'Tiết Đông (hành Thủy): giữ ấm không gian nghỉ ngơi và ưu tiên ngủ sâu về đêm.',
        }
      : {
          Xuân: 'Mùa Xuân (khí Mộc): vận động nhẹ buổi sáng, giữ giờ ngủ đều để không hụt đà.',
          Hạ: 'Mùa Hạ (khí Hỏa): chia quãng nghỉ giữa ngày, giảm dồn việc nóng vội cuối chiều.',
          Thu: 'Mùa Thu (khí Kim): tinh giản lịch trình, dành khoảng tĩnh giảm đa nhiệm kéo dài.',
          Đông: 'Mùa Đông (khí Thủy): giữ ấm không gian sống và tăng độ sâu giấc ngủ buổi tối.',
        };
    rhythmHighlights.push(seasonCue[season] ?? `Nhịp mùa sinh ${season}: cân đối cường độ sinh hoạt theo khí hậu tự nhiên.`);
  }
  rhythmSentences.push(ensureSentence((isBacPhai ? LIFE_STAGE_PACING_BAC_PHAI_VI : LIFE_STAGE_PACING_VI)[lifeStage]));
  if (dieuHau && dieuHauStems.length > 0) {
    rhythmHighlights.push(
      isBacPhai
        ? `Khí hậu Điều Hậu mùa ${season ?? 'sinh'}: nương theo hành ${joinListVi(dieuHauStems)} để điều tiết nếp sinh hoạt.`
        : `Điều Hậu mùa ${season ?? 'sinh'}: ưu tiên khí ${joinListVi(dieuHauStems)} làm mốc điều tiết môi trường sống.`,
    );
  } else if (chartMeta?.napAmVi) {
    rhythmHighlights.push(
      isBacPhai
        ? `Ngũ hành bản mệnh ${chartMeta.napAmVi}: giữ cân bằng động – tĩnh theo tiết khí tự nhiên.`
        : `Nền ngũ hành văn hóa: Bản Mệnh ${chartMeta.napAmVi}, chú trọng cân bằng động – tĩnh.`,
    );
  } else {
    rhythmHighlights.push(
      isBacPhai
        ? 'Nguyên tắc Bắc Phái văn hóa: giữ nhịp nghỉ ngơi đều đặn trong sinh hoạt hằng ngày.'
        : 'Nếp sinh hoạt văn hóa: ưu tiên giờ giấc điều độ và phục hồi tinh thần sau mỗi đợt bận.',
    );
  }

  const climateSection: ChapterSubSectionV2 = {
    id: 'tat-ach-climate',
    kind: 'interactions',
    headingVi: isBacPhai
      ? 'Tiết khí ngũ hành & Điều tiết năng lượng Điều Hậu'
      : silo === 'toan-thu'
        ? 'Cân bằng ngũ hành bản mệnh & Nhịp Điều Hậu'
        : 'Cân bằng ngũ hành mùa sinh & Nhịp Điều Hậu',
    bodyVi: trimSentenceListToWordBudget(rhythmSentences, isBacPhai ? 48 : 70),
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
    const lnSphere = getPalaceSpherePhrase(lnPalace.palaceName, 'tat-ach', true);
    timingSentences.push(
      isBacPhai
        ? `Theo mạch Thể–Dụng Bắc Phái năm ${year}, Đại Vận${ageSpan} đóng tại cung ${dhPalace.palaceName} (${dhPalace.branchVi}) phối cùng Lưu Niên tại cung ${lnPalace.palaceName} (${lnPalace.branchVi}).`
        : `Bước sang năm ${year}, Đại Hạn${ageSpan} an tại cung ${dhPalace.palaceName} (${dhPalace.branchVi}) còn Lưu Niên đi qua cung ${lnPalace.palaceName} (${lnPalace.branchVi}).`,
    );
    if (palace) {
      const oppIdx = getXungChieuIndex(palace.branchIndex);
      const hitsAxis =
        dhPalace.branchIndex === palace.branchIndex ||
        dhPalace.branchIndex === oppIdx ||
        lnPalace.branchIndex === palace.branchIndex ||
        lnPalace.branchIndex === oppIdx;
      const tatTimingVariant = (palace.branchIndex + dhPalace.branchIndex + lnPalace.branchIndex) % 4;
      const dhTermTat = isBacPhai ? 'Đại Vận' : 'Đại Hạn';
      const nonAxisTimingLines = [
        `Trọng tâm năm ${year} kéo lịch trình nghiêng về ${lnSphere}; duy trì nhịp nghỉ ngắn xen giữa tuần và khung giờ tối ổn định giúp giữ sức bền cho ${dhTermTat} ${dhPalace.palaceName}.`,
        `Nhịp vận năm ${year} hướng nhiều năng lượng sang ${lnSphere}; sắp xếp lịch vận động nhẹ và giờ tắt thiết bị cố định giúp nền ${dhTermTat} ${dhPalace.palaceName} vận hành thư thái hơn.`,
        `Trong năm ${year}, lịch trình tập trung nhiều vào ${lnSphere}; chủ động đặt khoảng phục hồi sau mỗi đợt cao điểm là cách giữ độ bền dài hơi trên chặng ${dhTermTat} ${dhPalace.palaceName}.`,
        `Năm ${year} mở rộng quỹ bận tâm sang ${lnSphere}; giữ nếp ăn nghỉ đúng giờ và tránh kéo dài lịch đa nhiệm cuối ngày giúp chặng ${dhTermTat} ${dhPalace.palaceName} ổn định nhịp sống.`,
      ];
      timingSentences.push(
        hitsAxis
          ? isBacPhai
            ? `Do trục vận năm ${year} chạm thẳng đường Tật Ách – Phụ Mẫu, giữ nhịp làm việc theo từng chặng ngắn và giờ nghỉ cố định giúp giảm quá tải cuối ngày.`
            : `Vì trục vận năm ${year} giao trực tiếp với cung Tật Ách – Phụ Mẫu, nên chia nhỏ khối lượng việc theo từng đợt và giữ khung giờ nghỉ cố định thay vì dồn sức liên tục.`
          : nonAxisTimingLines[tatTimingVariant]!,
      );
    }
  } else {
    timingSentences.push(
      isBacPhai
        ? `Trên trục Đại Vận và Lưu Niên${year ? ` năm ${year}` : ''} của Bắc Phái, phân bổ đều giờ tập trung và khoảng nghỉ tĩnh lặng giúp giữ nhịp sinh hoạt vững vàng.`
        : `Theo nhịp Đại Hạn và Lưu Niên${year ? ` năm ${year}` : ''}, chủ động điều chỉnh cường độ làm việc và chừa khoảng nghỉ hồi phục đóng vai trò nền tảng để giữ nhịp sống bền bỉ.`,
    );
  }

  const timingSection: ChapterSubSectionV2 = {
    id: 'tat-ach-timing',
    kind: 'timing',
    headingVi: isBacPhai
      ? (year ? `Đại Vận – Lưu Niên điều hòa sinh hoạt ${year}` : 'Đại Vận – Lưu Niên điều hòa sinh hoạt')
      : (year ? `Nhịp Đại Hạn & Lưu Niên điều tiết năm ${year}` : 'Nhịp Đại Hạn & Lưu Niên điều tiết'),
    bodyVi: trimSentenceListToWordBudget(timingSentences, isBacPhai ? 36 : 48),
  };

  const sections: readonly ChapterSubSectionV2[] = [coreSection, climateSection, timingSection];

  const stageLabelVi =
    lifeStage === 'youth'
      ? 'tuổi trẻ năng động'
      : lifeStage === 'mature'
        ? 'hậu vận khoan thai'
        : 'trung vận nhiều trọng trách';
  const namPhaiDieuHauVariants: readonly string[] = [
    `Theo tiết khí mùa ${season ?? 'sinh'}, bảng Điều Hậu khuyên nương khí ${joinListVi(dieuHauStems)} để điều hòa nhịp động – tĩnh cho giai đoạn ${stageLabelVi}.`,
    `Chiếu theo khí hậu ngũ hành mùa ${season ?? 'sinh'}, ưu tiên yếu tố ${joinListVi(dieuHauStems)} giúp giữ độ cân bằng giữa giờ làm việc và khoảng nghỉ ở chặng ${stageLabelVi}.`,
    `Đặt vào khung tiết khí mùa ${season ?? 'sinh'}, phép Điều Hậu lấy ${joinListVi(dieuHauStems)} làm điểm tựa giữ nhịp sinh hoạt hài hòa suốt chặng ${stageLabelVi}.`,
    `Trong khí tiết mùa ${season ?? 'sinh'}, nương theo hành ${joinListVi(dieuHauStems)} từ bảng Điều Hậu hỗ trợ ổn định nhịp nghỉ ngơi cho độ ${stageLabelVi}.`,
  ];
  const dieuHauPick = Math.abs(tatBoundarySeed) % namPhaiDieuHauVariants.length;
  const cleanDieuHauSummary = dieuHau
    ? trimClauseToWordBudget(
        dieuHauStems.length > 0
          ? isBacPhai
            ? `Đặt trục Bắc Phái Phi Tinh cạnh khí hậu ngũ hành mùa ${season ?? 'sinh'}, nhịp Điều Hậu ưu tiên hành ${joinListVi(dieuHauStems)} giúp giữ độ cân bằng động – tĩnh cho chặng ${stageLabelVi}.`
            : silo === 'toan-thu'
              ? `Chiếu theo tiết khí mùa ${season ?? 'sinh'} song hành chuẩn Toàn Thư, bảng Điều Hậu khuyên nương khí ${joinListVi(dieuHauStems)} để điều hòa nhịp sinh hoạt ở chặng ${stageLabelVi}.`
              : namPhaiDieuHauVariants[dieuHauPick]!
          : sanitizeConsumerProse(dieuHau.summaryVi),
        isBacPhai ? 32 : 42,
      )
    : undefined;
  const cleanDieuHauSource = dieuHau ? stripInternalCorpusMarkers(dieuHau.sourceVi) : undefined;
  const baziBlock: ChapterBaziBlockV2 | undefined = dieuHau && cleanDieuHauSummary && cleanDieuHauSource
    ? {
        verdict: 'thieu_can_cu',
        verdictLabelVi: 'Điều Hậu Bát Tự · Nhịp sinh hoạt',
        tuviDirection: 'undetermined',
        baziDirection: 'undetermined',
        summaryVi: cleanDieuHauSummary,
        practicalShiftVi: season
          ? isBacPhai
            ? `Nương Điều Hậu mùa ${season} để giữ không gian thoáng và giờ nghỉ đều.`
            : `Ứng dụng gợi ý Điều Hậu mùa ${season} vào bố trí không gian sống thoáng sáng và phân bổ giờ nghỉ hợp tiết khí trong ngày.`
          : 'Dùng gợi ý Điều Hậu ngũ hành để tham khảo cách sắp xếp không gian sống và giờ nghỉ điều độ.',
        baziSourceId: dieuHau.sourceId,
        baziSourceVi: cleanDieuHauSource,
        flipConditionVi:
          'Điều kiện thay đổi: bảng Điều Hậu phụ thuộc vào can Nhật chủ và chi tháng tiết khí.',
        dieuHauSourceVi: cleanDieuHauSource,
      }
    : undefined;

  const practicalImplicationVi = (() => {
    if (isBacPhai) {
      return `Trục Thể–Dụng tại Tật Ách (${palace?.branchVi ?? 'bản cung'}) khuyên giữ giờ làm và khoảng nghỉ rõ ràng theo mùa ${season ?? 'sinh'}.`;
    }
    if (lifeStage === 'youth') {
      return `Ở chặng tuổi trẻ mùa sinh ${season ?? 'này'}, giữ đều giờ ngủ, ăn uống điều độ và tránh thức khuya kéo dài để bảo toàn sức bền.`;
    }
    if (lifeStage === 'mature') {
      return `Ở độ tuổi hậu vận, giữ nhịp sống thư thái hài hòa với tiết khí mùa ${season ?? 'sinh'}, vận động nhẹ vừa sức mỗi sáng và ưu tiên giấc ngủ sâu là trọng tâm nuôi dưỡng tinh thần.`;
    }
    return `Trong nhịp công việc bận rộn, giữ khung giờ làm việc rạch ròi với khoảng phục hồi theo tiết khí mùa ${season ?? 'sinh'} giúp bảo toàn sức bền và tinh thần sáng suốt dài lâu.`;
  })();

  const guidanceBulletsVi: readonly string[] = isBacPhai
    ? [
        `Tại cung Tật Ách (${palace?.branchVi ?? 'bản cung'})${primaryStarName ? ` với trục ${primaryStarName}` : ''}, giữ đều nhịp động – tĩnh giữa các đợt tập trung cao.`,
        `Điều hòa giờ nghỉ khớp với tiết khí mùa ${season ?? 'sinh'}${dieuHauStems.length > 0 ? ` (khí ${joinListVi(dieuHauStems)})` : ''} trên nền trục Thể–Dụng văn hóa.`,
        `Chủ động đặt giờ kết thúc công việc cố định cuối ngày và duy trì khoảng nghỉ tĩnh lặng hằng tuần để bảo toàn sự thư thái.`,
      ]
    : [
        (() => {
          if (primaryStarName === 'Thiên Cơ' || primaryStarName === 'Thái Âm') {
            return `Khớp với nhịp ${primaryStarName} tại ${palace?.branchVi ?? 'Tật Ách'}, tắt thiết bị sớm trước giờ ngủ ít nhất 30 phút để giảm quá tải suy nghĩ về đêm.`;
          }
          if (primaryStarName === 'Liêm Trinh' || primaryStarName === 'Vũ Khúc' || primaryStarName === 'Thất Sát') {
            return `Với sắc thái cường độ cao của ${primaryStarName} tại ${palace?.branchVi ?? 'Tật Ách'}, đặt điểm dừng rõ cuối ngày và xen quãng giãn nhịp giữa tuần.`;
          }
          if (primaryStarName === 'Tham Lang' || primaryStarName === 'Thái Dương') {
            return `Tiết chế lịch giao tiếp dày đặc quanh nhịp ${primaryStarName} tại ${palace?.branchVi ?? 'Tật Ách'} để giữ đều giờ ăn ngủ mỗi ngày.`;
          }
          if (primaryStarName === 'Thiên Lương' || primaryStarName === 'Thiên Phủ') {
            return `Phát huy nếp điều độ của ${primaryStarName} tại ${palace?.branchVi ?? 'Tật Ách'}, tránh ôm đồm việc kéo dài vào buổi tối muộn.`;
          }
          return lifeStage === 'mature'
            ? 'Giữ khung giờ ngủ nghỉ đều đặn, ưu tiên vận động nhẹ bền bỉ và tránh dồn việc căng thẳng vào cuối ngày.'
            : 'Giữ khung giờ nghỉ ngơi cố định và phân rõ khoảng phục hồi sau các đợt làm việc cường độ cao.';
        })(),
        (() => {
          if (season === 'Xuân') {
            return 'Hài hòa với tiết khí mùa Xuân bằng thói quen vận động nhẹ buổi sáng ngoài trời và giãn cơ đều đặn.';
          }
          if (season === 'Hạ') {
            return 'Điều tiết nhịp mùa Hạ bằng cách xen quãng nghỉ ngắn giữa trưa, uống đủ nước và giảm áp lực dồn cuối chiều.';
          }
          if (season === 'Thu') {
            return 'Nương theo khí Thu thu liễm để tinh giản lịch đa nhiệm, giữ hơi thở đều và sắp xếp góc làm việc thoáng gọn.';
          }
          if (season === 'Đông') {
            return 'Bám nhịp mùa Đông tàng trữ: giữ ấm không gian sinh hoạt, hạn chế thức khuya và ưu tiên phục hồi sâu.';
          }
          return 'Theo dõi mức chịu tải thực tế theo từng tuần để kịp thời hạ nhịp trước khi quá sức.';
        })(),
        (() => {
          if (lifeStage === 'youth') {
            return 'Rèn thói quen đọc sách giấy trước khi ngủ và tập thể thao đều đặn mỗi tuần để nuôi sức bền tuổi trẻ.';
          }
          if (lifeStage === 'mature') {
            return 'Đi bộ khoan thai sáng sớm ngoài trời và giữ tâm thế nhẹ nhàng cùng gia đình để nuôi dưỡng sự an hòa.';
          }
          const midVariants = [
            'Chọn một buổi tản bộ chậm ngoài trời vào sáng cuối tuần giúp đầu óc thư thái và hồi sức tự nhiên.',
            'Viết gọn ba ưu tiên chính đầu buổi sáng để tránh ôm đồm việc vặt gây mỏi mệt tinh thần.',
            'Tránh mang chuyện công việc vào bữa cơm tối để không khí gia đình ấm cúng và giấc ngủ sâu hơn.',
            'Đứng dậy vươn vai năm phút sau mỗi giờ ngồi lâu giúp thả lỏng đôi mắt và giữ sự tỉnh táo.',
            'Dành nửa giờ đọc sách hoặc nghe nhạc nhẹ buổi tối thay cho màn hình điện thoại để tâm trí lắng dịu.',
            'Chia đều lịch gặp gỡ trong tuần thay vì dồn hết vào một ngày để năng lượng luôn ổn định.',
          ];
          const bIdx = palace?.branchIndex ?? 0;
          return midVariants[(Math.abs(tatBoundarySeed) + bIdx) % midVariants.length]!;
        })(),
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
