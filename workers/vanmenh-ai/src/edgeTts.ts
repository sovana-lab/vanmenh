// Microsoft Edge Neural TTS v2 (Sec-MS-GEC v2) for Cloudflare Workers
// Generates natural 24kHz MP3 Vietnamese speech with two genuinely distinct neural voices:
//   - nam-minh -> vi-VN-NamMinhNeural (warm, calm male Thầy Số)
//   - hoai-my  -> vi-VN-HoaiMyNeural  (gentle, articulate female voice)

export type ThaySoVoiceId = 'nam-minh' | 'hoai-my';

export const MAX_TTS_TEXT_CHARS = 2000;
export const TTS_CHUNK_MAX_CHARS = 900;
export const TTS_MAX_CHUNKS = 3;
export const EDGE_TTS_TOTAL_BUDGET_MS = 15_000;
const EDGE_TTS_CHUNK_TIMEOUT_MS = 8_000;
const EDGE_TTS_MIN_START_BUDGET_MS = 1_000;

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR_VERSION = '143';
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
const EDGE_WSS_BASE = `https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}`;
const WIN_EPOCH_SEC = 11644473600;

interface EdgeVoiceCandidate {
  readonly voiceName: string;
  readonly shortName: string;
  readonly rate: string;
  readonly pitch: string;
}

export const EDGE_VOICE_CANDIDATES: Record<ThaySoVoiceId, readonly EdgeVoiceCandidate[]> = {
  'nam-minh': [
    {
      voiceName: 'Microsoft Server Speech Text to Speech Voice (vi-VN, NamMinhNeural)',
      shortName: 'vi-VN-NamMinhNeural',
      rate: '-4%',
      pitch: '-2Hz',
    },
    {
      voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, BrianMultilingualNeural)',
      shortName: 'en-US-BrianMultilingualNeural',
      rate: '-4%',
      pitch: '-2Hz',
    },
    {
      voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, AndrewMultilingualNeural)',
      shortName: 'en-US-AndrewMultilingualNeural',
      rate: '-4%',
      pitch: '-2Hz',
    },
  ],
  'hoai-my': [
    {
      voiceName: 'Microsoft Server Speech Text to Speech Voice (vi-VN, HoaiMyNeural)',
      shortName: 'vi-VN-HoaiMyNeural',
      rate: '-2%',
      pitch: '+0Hz',
    },
    {
      voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, EmmaMultilingualNeural)',
      shortName: 'en-US-EmmaMultilingualNeural',
      rate: '-2%',
      pitch: '+0Hz',
    },
    {
      voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, AvaMultilingualNeural)',
      shortName: 'en-US-AvaMultilingualNeural',
      rate: '-2%',
      pitch: '+0Hz',
    },
  ],
};

// ---------------------------------------------------------------------------
// Sec-MS-GEC v2 token generator (ported from rany2/edge-tts drm.py)
// ---------------------------------------------------------------------------

const SHA256_INITIAL = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
] as const;

const SHA256_STATE = [
  0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a,
  0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2,
] as const;

const SHA256_SCHEDULE = [
  0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0x0cfa32ba,
  0xa622ee8c, 0xd1dd9491, 0xc0dd25a0, 0xf9e70ab6,
  0xf0c31573, 0x7058ce4e, 0x7188e606, 0x00e5ab33,
  0xd258b060, 0x72766564,
] as const;

const SHA256_ROUND_CONSTANTS = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
] as const;

const SHA256_ADJUSTMENT = 0xc9dc06a7;
const SHA256_BLOCK_CONSTANTS = [
  ...SHA256_ROUND_CONSTANTS.slice(0, 14),
  SHA256_ADJUSTMENT,
  ...SHA256_ROUND_CONSTANTS.slice(15),
];
const SHA256_SIGMA0_ADJUSTMENT = 0x059c0b80;
const SHA256_SIGMA1_ADJUSTMENT = 0x000b92c0;

const CS64_COEFFICIENTS: ReadonlyArray<readonly [number, number]> = [
  [0xe82e91b1, 0xb32700d0],
  [0x44de24c6, 0x88dff51d],
  [0x3beb65bc, 0x29514038],
  [0xc89c5933, 0xb328cbdf],
  [0x8d1ec211, 0xd405b4d5],
  [0x314ef5d5, 0x26e55f3c],
  [0xe92491b1, 0x607801c6],
  [0xf0a5b9d5, 0x82b2c1fb],
  [0x06064cf3, 0xfa51a3da],
  [0xda79fa60, 0x207cc464],
  [0xbed20560, 0x3c3c74f3],
  [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1],
  [0xcb49e3c6, 0xc5626167],
];

const CS64_FACTOR = 0x82893933;
const CS64_ADJUSTMENT0 = 0xf2f90b1a;
const CS64_ADJUSTMENT1 = 0x0b1a0000;

function rotr32(v: number, n: number): number {
  return ((v >>> n) | (v << (32 - n))) >>> 0;
}

function rol16(v: number): number {
  return ((v << 16) | (v >>> 16)) >>> 0;
}

function sigma0(v: number): number {
  return (rotr32(v, 7) ^ rotr32(v, 18) ^ (v >>> 3)) >>> 0;
}

function sigma1(v: number): number {
  return (rotr32(v, 17) ^ rotr32(v, 19) ^ (v >>> 10)) >>> 0;
}

function sha256Rounds(state: readonly number[], words: number[], firstRound = 0): number[] {
  let [a, b, c, d, e, f, g, h] = state;
  const constants = firstRound === 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
  for (let i = firstRound; i < 64; i++) {
    const s1 = (rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)) >>> 0;
    const ch = (g ^ (e & (f ^ g))) >>> 0;
    const t1 = (h + s1 + ch + constants[i]! + words[i]!) >>> 0;
    const s0 = (rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)) >>> 0;
    const maj = ((a & b) | (c & (a | b))) >>> 0;
    const t2 = (s0 + maj) >>> 0;

    h = g;
    g = f;
    f = e;
    e = (d + t1) >>> 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function expandSha256Schedule(words: number[], firstWord = 16): void {
  for (let i = firstWord; i < 64; i++) {
    words[i] = (sigma1(words[i - 2]!) + words[i - 7]! + sigma0(words[i - 15]!) + words[i - 16]!) >>> 0;
  }
}

function sha256Init(head7: Uint8Array): number[] {
  const words = new Array<number>(64).fill(0);
  words[14] = ((head7[0]! << 16) | (head7[1]! << 8) | head7[2]!) >>> 0;
  words[15] = ((head7[3]! << 24) | (head7[4]! << 16) | (head7[5]! << 8) | head7[6]!) >>> 0;

  for (let i = 16; i < 30; i++) {
    let val = SHA256_SCHEDULE[i - 16]!;
    if (i - 2 >= 14) {
      const s1 = sigma1(words[i - 2]!);
      val = (val + (i === 16 ? (s1 ^ SHA256_SIGMA1_ADJUSTMENT) >>> 0 : s1)) >>> 0;
    }
    if (i - 7 >= 14) {
      val = (val + words[i - 7]!) >>> 0;
    }
    if (i - 15 >= 14) {
      const s0 = sigma0(words[i - 15]!);
      val = (val + (i === 29 ? (s0 ^ SHA256_SIGMA0_ADJUSTMENT) >>> 0 : s0)) >>> 0;
    }
    words[i] = val >>> 0;
  }

  words[30] =
    (sigma1(words[28]!) +
      words[23]! +
      sigma0(words[15]!) +
      words[14]! +
      SHA256_ADJUSTMENT -
      SHA256_ROUND_CONSTANTS[14]) >>>
    0;

  expandSha256Schedule(words, 31);
  const working = sha256Rounds(SHA256_STATE, words, 14);
  return SHA256_INITIAL.map((x, idx) => (x + working[idx]!) >>> 0);
}

function sha256DigestV2(data: Uint8Array): Uint8Array {
  const length = 57 + data.length;
  const tail = data.subarray(7);
  const padZeros = (((55 - length) % 64) + 64) % 64;
  const padded = new Uint8Array(tail.length + 1 + padZeros + 8);
  padded.set(tail, 0);
  padded[tail.length] = 0x80;

  const bitLen = BigInt(length) * 8n;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Number((bitLen >> 32n) & 0xffffffffn), false);
  view.setUint32(padded.length - 4, Number(bitLen & 0xffffffffn), false);

  let state = sha256Init(data.subarray(0, 7));
  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = new Array<number>(64).fill(0);
    for (let i = 0; i < 16; i++) {
      words[i] = view.getUint32(offset + i * 4, false);
    }
    expandSha256Schedule(words, 16);
    const working = sha256Rounds(state, words, 0);
    state = state.map((x, idx) => (x + working[idx]!) >>> 0);
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, state[i]!, false);
  }
  return out;
}

function wordsLe4Even(data: Uint8Array): number[] {
  const padLen = (4 - (data.length % 4)) % 4;
  const padded = new Uint8Array(data.length + padLen);
  padded.set(data, 0);
  const view = new DataView(padded.buffer);
  const words: number[] = [];
  for (let i = 0; i < padded.length; i += 4) {
    words.push(view.getUint32(i, true));
  }
  if (words.length % 2 === 1) words.push(0);
  return words;
}

function cs64DigestV2(data: Uint8Array, digest: Uint8Array): [number, number] {
  const dv = new DataView(digest.buffer, digest.byteOffset, digest.byteLength);
  const keyA = (dv.getUint32(0, true) | 1) >>> 0;
  const keyB = (dv.getUint32(4, true) | 1) >>> 0;
  const factorA = Math.imul(keyA, CS64_FACTOR) >>> 0;
  const factorB = Math.imul(keyB, CS64_FACTOR) >>> 0;

  const terms: number[] = [];
  const offsets: number[] = [];
  for (let i = 0; i < CS64_COEFFICIENTS.length; i++) {
    const [coeff, off] = CS64_COEFFICIENTS[i]!;
    terms.push(Math.imul(coeff, i % 2 === 0 ? factorA : factorB) >>> 0);
    offsets.push(off);
  }

  const prefixed = new Uint8Array(data.length + 1);
  prefixed[0] = 0;
  prefixed.set(data, 1);
  const words = wordsLe4Even(prefixed);

  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    let term = Math.imul(word, i % 2 === 0 ? keyA : keyB) >>> 0;
    let offset = Math.imul(rol16(word), i % 2 === 0 ? 0xef0569fb : 0xc31713db) >>> 0;
    if (i === 0) {
      term = (term + (Math.imul(CS64_ADJUSTMENT0, factorA) >>> 0)) >>> 0;
      offset = (offset + CS64_ADJUSTMENT1) >>> 0;
    }
    terms.push(term);
    offsets.push(offset);
  }

  let swapAcc = 0;
  let swapLast = 0;
  let state = 0;
  let acc = 0;

  for (let i = 0; i < terms.length; i += 2) {
    const x = terms[i]!;
    const y = terms[i + 1]!;
    let t = rol16((offsets[i]! + x) >>> 0);
    let q = Math.imul(t, 0x76f50f34) >>> 0;
    swapAcc = (swapAcc + (((Math.imul(rol16(q), 0xc3efea97) >>> 0) + q) >>> 0)) >>> 0;
    t = rol16((offsets[i + 1]! + y) >>> 0);
    q = Math.imul(t, 0x1881ce3c) >>> 0;
    swapLast = ((Math.imul(rol16(q), 0x35bd1ec9) >>> 0) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;

    state = ((Math.imul(state, keyA) >>> 0) + x) >>> 0;
    state = Math.imul(rol16(state), 0xcf98b111) >>> 0;
    state = Math.imul(rol16(state), 0x87085b9f) >>> 0;
    state = Math.imul(rol16(state), 0x12ceb96d) >>> 0;
    state = Math.imul(rol16(state), 0x257e1d83) >>> 0;
    acc = (acc + state) >>> 0;

    t = ((Math.imul(state, keyB) >>> 0) + y) >>> 0;
    t = Math.imul(rol16(t), 0xa27416f5) >>> 0;
    t = Math.imul(rol16(t), 0xd38396ff) >>> 0;
    state = Math.imul(rol16(Math.imul(rol16(t), 0x7c932b89) >>> 0), 0xbfa49f69) >>> 0;
    acc = (acc + state) >>> 0;
  }

  return [(swapLast ^ state) >>> 0, (swapAcc ^ acc) >>> 0];
}

function bytesToUpperHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, '0');
  }
  return out.toUpperCase();
}

export function generateSecMsGecV2(unixSeconds = Date.now() / 1000): string {
  const ticksSec = Math.floor(unixSeconds + WIN_EPOCH_SEC);
  const rounded = ticksSec - (ticksSec % 300);
  const ticks100ns = BigInt(rounded) * 10_000_000n;
  const input = new TextEncoder().encode(`${ticks100ns.toString()}${TRUSTED_CLIENT_TOKEN}`);

  const sha = sha256DigestV2(input);
  const [cs0, cs1] = cs64DigestV2(input, sha);
  const csBytes = new Uint8Array(8);
  const csView = new DataView(csBytes.buffer);
  csView.setUint32(0, cs0, true);
  csView.setUint32(4, cs1, true);

  return `${bytesToUpperHex(csBytes)}-${bytesToUpperHex(sha)}`;
}

function generateRandomHex(bytesLen: number): string {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return bytesToUpperHex(arr);
}

// ---------------------------------------------------------------------------
// Vietnamese speech text preparation & natural SSML phrasing
// ---------------------------------------------------------------------------

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function clampUtf16CutIndex(str: string, cutIdx: number): number {
  if (cutIdx <= 0 || cutIdx >= str.length) return cutIdx;
  const prev = str.charCodeAt(cutIdx - 1);
  const next = str.charCodeAt(cutIdx);
  if (prev >= 0xd800 && prev <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
    return cutIdx - 1;
  }
  return cutIdx;
}

export function sanitizeVietnameseForSpeech(raw: string, maxChars = MAX_TTS_TEXT_CHARS): string {
  const cleaned = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+):\*\*/g, '$1. ')
    .replace(/\*\*([^*]+)\*\*\s*:/g, '$1. ')
    .replace(/[#*_`>~]/g, ' ')
    .replace(/\s*&\s*/g, ' và ')
    .replace(/\bĐH\b/g, 'Đại Hạn')
    .replace(/\bĐV\./g, 'Đại Vận ')
    .replace(/\bLN\./g, 'Lưu Niên ')
    .replace(/\bLN\b/g, 'Lưu Niên')
    .replace(/\bVCD\b/g, 'Vô Chính Diệu')
    .replace(/\s*·\s*/g, ', ')
    .replace(/[•▪▸→↓↑]/g, '. ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, '. ')
    .replace(/\.\s*\./g, '.')
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxChars) return cleaned;
  const safeMax = clampUtf16CutIndex(cleaned, maxChars);
  const cut = cleaned.slice(0, safeMax);
  const lastStop = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('!'), cut.lastIndexOf('?'));
  if (lastStop > maxChars * 0.6) {
    return cut.slice(0, lastStop + 1).trim();
  }
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut).trim();
}

function findBoundaryIndex(slice: string, minSplitAt: number, chars: readonly string[]): number {
  const minIdx = Math.max(0, minSplitAt - 1);
  for (let i = slice.length - 1; i >= minIdx; i--) {
    const ch = slice[i]!;
    if (!chars.includes(ch)) continue;
    const next = slice[i + 1];
    if (next === undefined || /\s/.test(next)) {
      return i + 1;
    }
  }
  return -1;
}

export function splitSpeechIntoChunks(
  text: string,
  maxChunkChars = TTS_CHUNK_MAX_CHARS,
  maxChunks = TTS_MAX_CHUNKS,
): string[] {
  const trimmed = text.trim();
  if (!trimmed || maxChunkChars <= 0 || maxChunks <= 0) return [];
  if (trimmed.length <= maxChunkChars) return [trimmed];

  const chunks: string[] = [];
  let remaining = trimmed;
  const minBreak = Math.floor(maxChunkChars * 0.65);

  while (remaining.length > 0 && chunks.length < maxChunks) {
    if (remaining.length <= maxChunkChars) {
      chunks.push(remaining);
      break;
    }

    const remainingSlotsAfterThis = maxChunks - chunks.length - 1;
    const minRequired = Math.max(
      minBreak,
      remaining.length - remainingSlotsAfterThis * maxChunkChars,
    );

    const safeHardCut = clampUtf16CutIndex(remaining, maxChunkChars) || maxChunkChars;
    let splitAt = -1;

    if (minRequired < safeHardCut) {
      const slice = remaining.slice(0, safeHardCut);
      splitAt = findBoundaryIndex(slice, minRequired, ['.', '!', '?', ';']);
      if (splitAt < minRequired) {
        splitAt = findBoundaryIndex(slice, minRequired, [',', ':', '–', '—']);
      }
      if (splitAt < minRequired) {
        const lastSpace = slice.lastIndexOf(' ');
        splitAt = lastSpace >= minRequired ? lastSpace : safeHardCut;
      }
    } else {
      splitAt = safeHardCut;
    }

    const piece = remaining.slice(0, splitAt).trim();
    if (piece) {
      chunks.push(piece);
    }
    remaining = remaining.slice(splitAt).trim();
  }

  return chunks;
}

export function concatUint8Arrays(parts: readonly Uint8Array[]): Uint8Array {
  if (parts.length === 1) return parts[0]!;
  const totalLen = parts.reduce((sum, p) => sum + p.byteLength, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of parts) {
    merged.set(part, offset);
    offset += part.byteLength;
  }
  return merged;
}

function buildNaturalSsml(text: string, profile: EdgeVoiceCandidate): string {
  return (
    `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>` +
    `<voice name='${profile.voiceName}'>` +
    `<prosody pitch='${profile.pitch}' rate='${profile.rate}' volume='+0%'>${escapeXml(text)}</prosody>` +
    `</voice></speak>`
  );
}

function dateToEdgeString(d = new Date()): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${days[d.getUTCDay()]} ${months[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} GMT+0000 (Coordinated Universal Time)`;
}

// ---------------------------------------------------------------------------
// Cloudflare Workers WebSocket synthesis
// ---------------------------------------------------------------------------

export async function synthesizeEdgeTtsMp3(
  rawText: string,
  voiceId: ThaySoVoiceId = 'nam-minh',
  totalBudgetMs = EDGE_TTS_TOTAL_BUDGET_MS,
): Promise<{ mp3: Uint8Array; voiceUsed: string }> {
  const text = sanitizeVietnameseForSpeech(rawText, MAX_TTS_TEXT_CHARS);
  const chunks = splitSpeechIntoChunks(text, TTS_CHUNK_MAX_CHARS, TTS_MAX_CHUNKS);
  if (chunks.length === 0) {
    throw new Error('Empty text for TTS');
  }

  const effectiveBudgetMs = Math.max(1, totalBudgetMs);
  const deadline = Date.now() + effectiveBudgetMs;
  const minRetryBudgetMs = Math.min(
    EDGE_TTS_MIN_START_BUDGET_MS,
    Math.floor(effectiveBudgetMs * 0.25),
  );

  const candidates = EDGE_VOICE_CANDIDATES[voiceId] ?? EDGE_VOICE_CANDIDATES['nam-minh'];
  let clockSkewSec = 0;
  let lastErr: Error = new Error('Edge TTS failed');

  for (let candidateIdx = 0; candidateIdx < candidates.length; candidateIdx++) {
    const candidate = candidates[candidateIdx]!;
    const candidateRemainingMs = deadline - Date.now();
    if (
      candidateRemainingMs <= 0 ||
      (candidateIdx > 0 && candidateRemainingMs < minRetryBudgetMs)
    ) {
      lastErr = new Error('Edge TTS budget exceeded');
      break;
    }

    try {
      const mp3Parts: Uint8Array[] = [];
      for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
        const chunkText = chunks[chunkIdx]!;
        const chunkRemainingMs = deadline - Date.now();
        if (
          chunkRemainingMs <= 0 ||
          (chunkIdx > 0 && chunkRemainingMs < minRetryBudgetMs)
        ) {
          throw new Error('Edge TTS budget exceeded');
        }

        const connId = generateRandomHex(16).toLowerCase();
        const muid = generateRandomHex(16);
        const secMsGec = generateSecMsGecV2(Date.now() / 1000 + clockSkewSec);
        const url =
          `${EDGE_WSS_BASE}&ConnectionId=${connId}` +
          `&Sec-MS-GEC=${secMsGec}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;

        const upgradeTimeoutMs = Math.min(EDGE_TTS_CHUNK_TIMEOUT_MS, chunkRemainingMs);
        const abortCtrl = new AbortController();
        const fetchTimer = setTimeout(() => abortCtrl.abort(), upgradeTimeoutMs);
        let resp: Response;
        try {
          resp = await fetch(url, {
            signal: abortCtrl.signal,
            headers: {
              Upgrade: 'websocket',
              Pragma: 'no-cache',
              'Cache-Control': 'no-cache',
              Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
              'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`,
              'Accept-Encoding': 'gzip, deflate, br, zstd',
              'Accept-Language': 'en-US,en;q=0.9',
              Cookie: `muid=${muid};`,
            },
          });
        } catch (fetchErr) {
          if (abortCtrl.signal.aborted) {
            throw new Error(
              deadline - Date.now() <= 0 ? 'Edge TTS budget exceeded' : 'Edge TTS timeout',
            );
          }
          throw fetchErr;
        } finally {
          clearTimeout(fetchTimer);
        }

        const ws = (resp as unknown as { webSocket?: WebSocket }).webSocket;
        if (!ws) {
          const serverDate = resp.headers.get('Date');
          if (resp.status === 403 && serverDate) {
            const parsed = Date.parse(serverDate);
            if (!Number.isNaN(parsed)) {
              clockSkewSec = (parsed - Date.now()) / 1000;
            }
          }
          throw new Error(`Edge TTS WebSocket upgrade failed (HTTP ${resp.status})`);
        }

        const streamRemainingMs = deadline - Date.now();
        if (streamRemainingMs <= 0) {
          try {
            ws.close();
          } catch {
            // ignore close errors
          }
          throw new Error('Edge TTS budget exceeded');
        }

        try {
          (ws as unknown as { binaryType?: string }).binaryType = 'arraybuffer';
        } catch {
          // ignore if read-only
        }
        (ws as unknown as { accept(): void }).accept();

        const chunkMp3 = await streamEdgeAudio(
          ws,
          chunkText,
          candidate,
          Math.min(EDGE_TTS_CHUNK_TIMEOUT_MS, streamRemainingMs),
        );
        mp3Parts.push(chunkMp3);
      }

      return { mp3: concatUint8Arrays(mp3Parts), voiceUsed: candidate.shortName };
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
      if (!lastErr.message.startsWith('Edge TTS WebSocket upgrade failed')) {
        console.error(`[edgeTts] candidate=${candidate.shortName} failed:`, lastErr.message);
      }
      if (lastErr.message === 'Edge TTS budget exceeded') {
        break;
      }
    }
  }

  throw lastErr;
}

function streamEdgeAudio(
  ws: WebSocket,
  text: string,
  profile: EdgeVoiceCandidate,
  timeoutMs = EDGE_TTS_CHUNK_TIMEOUT_MS,
): Promise<Uint8Array> {
  const requestId = generateRandomHex(16).toLowerCase();
  const timestamp = dateToEdgeString();
  const chunks: Uint8Array[] = [];
  const pendingReads: Promise<void>[] = [];

  return new Promise<Uint8Array>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      finish(new Error('Edge TTS timeout'));
    }, Math.max(1, timeoutMs));

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // ignore close errors
      }
      if (err) {
        reject(err);
        return;
      }
      Promise.all(pendingReads)
        .then(() => {
          const totalLen = chunks.reduce((sum, c) => sum + c.byteLength, 0);
          if (totalLen === 0) {
            reject(new Error('Edge TTS returned empty audio'));
            return;
          }
          const merged = new Uint8Array(totalLen);
          let offset = 0;
          for (const c of chunks) {
            merged.set(c, offset);
            offset += c.byteLength;
          }
          resolve(merged);
        })
        .catch((e) => reject(e instanceof Error ? e : new Error(String(e))));
    };

    const pushBinaryFrame = (buf: Uint8Array) => {
      if (buf.byteLength < 2) return;
      const headerLen = (buf[0]! << 8) | buf[1]!;
      const audioStart = 2 + headerLen;
      if (audioStart < buf.byteLength) {
        chunks.push(buf.slice(audioStart));
      }
    };

    ws.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        if (event.data.includes('Path:turn.end')) {
          finish();
        }
        return;
      }
      if (event.data instanceof ArrayBuffer) {
        pushBinaryFrame(new Uint8Array(event.data));
      } else if (ArrayBuffer.isView(event.data)) {
        pushBinaryFrame(new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength));
      } else if (typeof Blob !== 'undefined' && event.data instanceof Blob) {
        const idx = chunks.length;
        chunks.push(new Uint8Array(0));
        pendingReads.push(
          event.data.arrayBuffer().then((ab) => {
            const buf = new Uint8Array(ab);
            if (buf.byteLength < 2) return;
            const headerLen = (buf[0]! << 8) | buf[1]!;
            const audioStart = 2 + headerLen;
            if (audioStart < buf.byteLength) {
              chunks[idx] = buf.slice(audioStart);
            }
          }),
        );
      }
    });

    ws.addEventListener('error', () => {
      finish(new Error('Edge TTS WebSocket error'));
    });

    ws.addEventListener('close', () => {
      if (chunks.length > 0) {
        finish();
      } else {
        finish(new Error('Edge TTS WebSocket closed without audio'));
      }
    });

    const configMsg =
      `X-Timestamp:${timestamp}\r\n` +
      `Content-Type:application/json; charset=utf-8\r\n` +
      `Path:speech.config\r\n\r\n` +
      JSON.stringify({
        context: {
          synthesis: {
            audio: {
              metadataoptions: { sentenceBoundaryEnabled: 'true', wordBoundaryEnabled: 'false' },
              outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
            },
          },
        },
      }) +
      '\r\n';

    const ssmlMsg =
      `X-RequestId:${requestId}\r\n` +
      `Content-Type:application/ssml+xml\r\n` +
      `X-Timestamp:${timestamp}Z\r\n` +
      `Path:ssml\r\n\r\n` +
      buildNaturalSsml(text, profile);

    ws.send(configMsg);
    ws.send(ssmlMsg);
  });
}
