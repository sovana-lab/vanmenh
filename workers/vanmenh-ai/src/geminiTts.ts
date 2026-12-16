// Gemini 2.5 Flash TTS (audio/wav) for Vietnamese Thầy Số voice
// Returns 24kHz 16-bit mono WAV playable natively across all desktop & mobile browsers.

import {
  MAX_TTS_TEXT_CHARS,
  TTS_CHUNK_MAX_CHARS,
  TTS_MAX_CHUNKS,
  clampUtf16CutIndex,
  concatUint8Arrays,
  splitSpeechIntoChunks,
} from './edgeTts';

export type ThaySoVoiceId = 'nam-minh' | 'hoai-my';

export const GEMINI_TTS_TOTAL_BUDGET_MS = 20_000;
const GEMINI_TTS_CHUNK_TIMEOUT_MS = 10_000;
const GEMINI_TTS_MIN_START_BUDGET_MS = 1_000;
const GEMINI_TTS_RETRY_BACKOFF_MS = 1_000;

const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const GEMINI_VOICE_MAP: Record<ThaySoVoiceId, { voiceNames: readonly string[]; styleCue: string }> = {
  'nam-minh': {
    voiceNames: ['Charon', 'Fenrir'],
    styleCue:
      'Đọc bằng giọng nam Việt Nam trầm ấm, khoan thai, điềm đạm như một bậc thầy Tử Vi giàu kinh nghiệm, phát âm chuẩn từng từ Hán-Việt và ngắt nghỉ tự nhiên:',
  },
  'hoai-my': {
    voiceNames: ['Kore', 'Aoede', 'Leda'],
    styleCue:
      'Đọc bằng giọng nữ Việt Nam dịu dàng, truyền cảm, mạch lạc và ấm áp, phát âm chuẩn từng từ Hán-Việt và ngắt nghỉ tự nhiên:',
  },
};

export function sanitizeVietnameseForSpeech(raw: string, maxChars = MAX_TTS_TEXT_CHARS): string {
  const cleaned = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>~]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\bĐH\b/g, 'Đại Hạn')
    .replace(/\bĐV\./g, 'Đại Vận ')
    .replace(/\bLN\./g, 'Lưu Niên ')
    .replace(/\bLN\b/g, 'Lưu Niên')
    .replace(/\bVCD\b/g, 'Vô Chính Diệu')
    .replace(/·/g, ', ')
    .replace(/[•▪▸→↓↑]/g, ', ')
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

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function wrapPcm16MonoAsWav(pcm: Uint8Array, sampleRate = 24000): Uint8Array {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.byteLength, true);

  const wav = new Uint8Array(44 + pcm.byteLength);
  wav.set(new Uint8Array(header), 0);
  wav.set(pcm, 44);
  return wav;
}

function readAscii4(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset]!,
    bytes[offset + 1]!,
    bytes[offset + 2]!,
    bytes[offset + 3]!,
  );
}

function assertValidPcm16(pcm: Uint8Array): void {
  if (pcm.byteLength === 0 || pcm.byteLength % 2 !== 0) {
    throw new Error(`TTS upstream returned invalid PCM16 byte length (${pcm.byteLength})`);
  }
}

function extractWavPcm16Mono(wav: Uint8Array): { pcm: Uint8Array; sampleRate: number } | null {
  if (wav.byteLength < 44) return null;
  if (readAscii4(wav, 0) !== 'RIFF' || readAscii4(wav, 8) !== 'WAVE') return null;

  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const riffSize = view.getUint32(4, true);
  if (riffSize < 36 || 8 + riffSize > wav.byteLength) return null;

  const riffEnd = 8 + riffSize;
  let sampleRate = 0;
  let validFmt = false;
  let pcm: Uint8Array | null = null;
  let offset = 12;

  while (offset + 8 <= riffEnd) {
    const chunkId = readAscii4(wav, offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkSize;
    if (dataEnd > riffEnd) return null;

    if (chunkId === 'fmt ' && chunkSize >= 16) {
      const audioFormat = view.getUint16(dataStart, true);
      const numChannels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      const bitsPerSample = view.getUint16(dataStart + 14, true);
      validFmt = audioFormat === 1 && numChannels === 1 && bitsPerSample === 16 && sampleRate > 0;
    } else if (chunkId === 'data') {
      if (chunkSize === 0 || chunkSize % 2 !== 0) return null;
      pcm = wav.subarray(dataStart, dataEnd);
    }

    offset = dataEnd + (chunkSize % 2);
  }

  if (!validFmt || !pcm || pcm.byteLength === 0 || pcm.byteLength % 2 !== 0) return null;
  return { pcm, sampleRate };
}

function redactSensitive(input: string, apiKey?: string): string {
  let out = input;
  if (apiKey && apiKey.length >= 6) {
    out = out.split(apiKey).join('[REDACTED]');
  }
  return out
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
}

function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

async function fetchGeminiAudioChunk(
  endpoint: string,
  styleCue: string,
  chunkText: string,
  voiceName: string,
  apiKey: string,
  deadline: number,
  minRetryBudgetMs: number,
): Promise<{ rawBytes: Uint8Array; mime: string }> {
  const payloadBody = JSON.stringify({
    contents: [
      {
        parts: [{ text: `${styleCue}\n\n${chunkText}` }],
      },
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
    },
  });

  for (let attempt = 0; attempt < 2; attempt++) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      throw new Error('Gemini TTS budget exceeded');
    }

    const attemptTimeoutMs = Math.min(GEMINI_TTS_CHUNK_TIMEOUT_MS, remainingMs);
    const abortCtrl = new AbortController();
    const timer = setTimeout(() => abortCtrl.abort(), attemptTimeoutMs);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        signal: abortCtrl.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: payloadBody,
      });

      if (!resp.ok) {
        const shouldRetry = attempt === 0 && (resp.status === 429 || resp.status === 503);
        if (shouldRetry) {
          const afterFailRemainingMs = deadline - Date.now();
          if (afterFailRemainingMs > GEMINI_TTS_RETRY_BACKOFF_MS + minRetryBudgetMs) {
            clearTimeout(timer);
            await new Promise((r) => setTimeout(r, GEMINI_TTS_RETRY_BACKOFF_MS));
            continue;
          }
        }
        const status = resp.status;
        const errText = (await raceWithAbort(resp.text(), abortCtrl.signal).catch(() => '')).slice(0, 240);
        console.error(
          `[geminiTts] voice=${voiceName} status=${status} body=${redactSensitive(errText, apiKey)}`,
        );
        if (status === 429) {
          throw new Error('TTS_RATE_LIMITED');
        }
        throw new Error(`TTS upstream HTTP ${status}`);
      }

      const json = (await raceWithAbort(resp.json(), abortCtrl.signal)) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };

      const inline = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) {
        throw new Error('TTS upstream returned no audio');
      }

      return {
        rawBytes: base64ToUint8Array(inline.data),
        mime: (inline.mimeType ?? '').toLowerCase(),
      };
    } catch (err) {
      if (abortCtrl.signal.aborted) {
        throw new Error(
          deadline - Date.now() <= 0 ? 'Gemini TTS budget exceeded' : 'Gemini TTS timeout',
        );
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Gemini TTS budget exceeded');
}

export async function synthesizeGeminiTtsWav(
  rawText: string,
  voiceId: ThaySoVoiceId,
  apiKey: string,
  budgetMs = GEMINI_TTS_TOTAL_BUDGET_MS,
): Promise<Uint8Array> {
  const text = sanitizeVietnameseForSpeech(rawText, MAX_TTS_TEXT_CHARS);
  const chunks = splitSpeechIntoChunks(text, TTS_CHUNK_MAX_CHARS, TTS_MAX_CHUNKS);
  if (chunks.length === 0) {
    throw new Error('Empty text for TTS');
  }

  const profile = GEMINI_VOICE_MAP[voiceId] ?? GEMINI_VOICE_MAP['nam-minh'];
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}:generateContent`;
  const effectiveBudgetMs = Math.max(1, budgetMs);
  const deadline = Date.now() + effectiveBudgetMs;
  const minRetryBudgetMs = Math.min(GEMINI_TTS_MIN_START_BUDGET_MS, Math.floor(effectiveBudgetMs / 4));

  let lastErr: Error = new Error('TTS upstream failed');

  for (let voiceIdx = 0; voiceIdx < profile.voiceNames.length; voiceIdx++) {
    const voiceName = profile.voiceNames[voiceIdx]!;
    const voiceRemainingMs = deadline - Date.now();
    if (voiceRemainingMs <= 0 || (voiceIdx > 0 && voiceRemainingMs < minRetryBudgetMs)) {
      lastErr = new Error('Gemini TTS budget exceeded');
      break;
    }

    try {
      if (chunks.length === 1) {
        const { rawBytes, mime } = await fetchGeminiAudioChunk(
          endpoint,
          profile.styleCue,
          chunks[0]!,
          voiceName,
          apiKey,
          deadline,
          minRetryBudgetMs,
        );
        if (mime.includes('wav') || mime.includes('mpeg') || mime.includes('mp3')) {
          if (rawBytes.byteLength === 0) {
            throw new Error('TTS upstream returned empty audio');
          }
          return rawBytes;
        }
        assertValidPcm16(rawBytes);
        const rateMatch = mime.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
        return wrapPcm16MonoAsWav(rawBytes, sampleRate);
      }

      const pcmParts: Uint8Array[] = [];
      let expectedSampleRate: number | null = null;

      for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
        const chunkText = chunks[chunkIdx]!;
        const chunkRemainingMs = deadline - Date.now();
        if (chunkRemainingMs <= 0 || (chunkIdx > 0 && chunkRemainingMs < minRetryBudgetMs)) {
          throw new Error('Gemini TTS budget exceeded');
        }

        const { rawBytes, mime } = await fetchGeminiAudioChunk(
          endpoint,
          profile.styleCue,
          chunkText,
          voiceName,
          apiKey,
          deadline,
          minRetryBudgetMs,
        );

        let chunkPcm: Uint8Array;
        let chunkRate: number;
        if (mime.includes('wav')) {
          const parsed = extractWavPcm16Mono(rawBytes);
          if (!parsed) {
            throw new Error('TTS upstream returned unsupported WAV format');
          }
          chunkPcm = parsed.pcm;
          chunkRate = parsed.sampleRate;
        } else if (mime.includes('mpeg') || mime.includes('mp3')) {
          throw new Error('TTS upstream returned non-WAV audio for multi-chunk synthesis');
        } else {
          assertValidPcm16(rawBytes);
          const rateMatch = mime.match(/rate=(\d+)/);
          chunkRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
          chunkPcm = rawBytes;
        }

        if (expectedSampleRate === null) {
          expectedSampleRate = chunkRate;
        } else if (chunkRate !== expectedSampleRate) {
          throw new Error(`TTS upstream sample rate mismatch (${chunkRate} vs ${expectedSampleRate})`);
        }
        pcmParts.push(chunkPcm);
      }

      return wrapPcm16MonoAsWav(concatUint8Arrays(pcmParts), expectedSampleRate ?? 24000);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      if (error.message === 'TTS_RATE_LIMITED') {
        throw error;
      }
      lastErr = error;
      if (error.message === 'Gemini TTS budget exceeded' || deadline - Date.now() <= 0) {
        break;
      }
    }
  }

  throw lastErr;
}
