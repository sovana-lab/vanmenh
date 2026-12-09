// Gemini 2.5 Flash TTS (audio/wav) for Vietnamese Thầy Số voice
// Returns 24kHz 16-bit mono WAV playable natively across all desktop & mobile browsers.

export type ThaySoVoiceId = 'nam-minh' | 'hoai-my';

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

export function sanitizeVietnameseForSpeech(raw: string, maxChars = 480): string {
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
  const cut = cleaned.slice(0, maxChars);
  const lastStop = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('!'), cut.lastIndexOf('?'));
  return (lastStop > maxChars * 0.6 ? cut.slice(0, lastStop + 1) : cut).trim();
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

export async function synthesizeGeminiTtsWav(
  rawText: string,
  voiceId: ThaySoVoiceId,
  apiKey: string,
): Promise<Uint8Array> {
  const text = sanitizeVietnameseForSpeech(rawText);
  if (!text) {
    throw new Error('Empty text for TTS');
  }

  const profile = GEMINI_VOICE_MAP[voiceId] ?? GEMINI_VOICE_MAP['nam-minh'];
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}:generateContent`;

  let lastErr: Error = new Error('TTS upstream failed');

  for (const voiceName of profile.voiceNames) {
    const payloadBody = JSON.stringify({
      contents: [
        {
          parts: [{ text: `${profile.styleCue}\n\n${text}` }],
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

    let resp: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: payloadBody,
      });
      if (resp.ok || (resp.status !== 429 && resp.status !== 503)) break;
      await new Promise((r) => setTimeout(r, 1000));
    }

    if (!resp || !resp.ok) {
      const status = resp?.status ?? 503;
      const errText = resp ? (await resp.text().catch(() => '')).slice(0, 240) : 'no-response';
      console.error(
        `[geminiTts] voice=${voiceName} status=${status} body=${redactSensitive(errText, apiKey)}`,
      );
      if (status === 429) {
        throw new Error('TTS_RATE_LIMITED');
      }
      lastErr = new Error(`TTS upstream HTTP ${status}`);
      continue;
    }

    const json = (await resp.json()) as {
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
      lastErr = new Error('TTS upstream returned no audio');
      continue;
    }

    const rawBytes = base64ToUint8Array(inline.data);
    const mime = (inline.mimeType ?? '').toLowerCase();
    if (mime.includes('wav') || mime.includes('mpeg') || mime.includes('mp3')) {
      return rawBytes;
    }

    const rateMatch = mime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    return wrapPcm16MonoAsWav(rawBytes, sampleRate);
  }

  throw lastErr;
}
