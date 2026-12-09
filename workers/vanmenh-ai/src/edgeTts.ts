// Edge Neural TTS over WebSocket for Cloudflare Workers (vi-VN-NamMinhNeural / vi-VN-HoaiMyNeural)
// Generates crisp MP3 audio in Vietnamese with deep, calm "Thầy Số" cadence.

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const EDGE_WSS_URL =
  `https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}`;
const WIN_EPOCH_OFFSET_SEC = 11644473600;

export type ThaySoVoiceId = 'nam-minh' | 'hoai-my';

const VOICE_MAP: Record<ThaySoVoiceId, { voiceName: string; defaultRate: string; defaultPitch: string }> = {
  'nam-minh': {
    voiceName: 'vi-VN-NamMinhNeural',
    defaultRate: '-8%',
    defaultPitch: '-4Hz',
  },
  'hoai-my': {
    voiceName: 'vi-VN-HoaiMyNeural',
    defaultRate: '-5%',
    defaultPitch: '-2Hz',
  },
};

async function generateSecMsGec(): Promise<string> {
  const sec = BigInt(Math.floor(Date.now() / 1000)) + BigInt(WIN_EPOCH_OFFSET_SEC);
  const rounded = (sec / 300n) * 300n;
  const ticks = rounded * 10_000_000n;
  const input = `${ticks.toString()}${TRUSTED_CLIENT_TOKEN}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sanitizeVietnameseForSpeech(raw: string, maxChars = 1200): string {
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

function splitIntoSpeechChunks(text: string, maxLen = 180): string[] {
  const sentences = text.split(/(?<=[.!?;:])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current ? `${current} ${s}` : s).length <= maxLen) {
      current = current ? `${current} ${s}` : s;
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        const words = s.split(/\s+/);
        let buf = '';
        for (const w of words) {
          if ((buf ? `${buf} ${w}` : w).length <= maxLen) {
            buf = buf ? `${buf} ${w}` : w;
          } else {
            if (buf) chunks.push(buf);
            buf = w;
          }
        }
        current = buf;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeGoogleViFallbackMp3(text: string): Promise<Uint8Array> {
  const parts = splitIntoSpeechChunks(text, 180).slice(0, 8);
  const buffers: Uint8Array[] = [];
  for (const part of parts) {
    const url =
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=vi&ttsspeed=0.92&q=${encodeURIComponent(part)}`;
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    if (!r.ok) {
      throw new Error(`Fallback TTS HTTP ${r.status}`);
    }
    buffers.push(new Uint8Array(await r.arrayBuffer()));
  }
  const total = buffers.reduce((s, b) => s + b.byteLength, 0);
  const merged = new Uint8Array(total);
  let off = 0;
  for (const b of buffers) {
    merged.set(b, off);
    off += b.byteLength;
  }
  return merged;
}

export async function synthesizeEdgeTtsMp3(
  rawText: string,
  voiceId: ThaySoVoiceId = 'nam-minh',
  rateOverride?: string,
  pitchOverride?: string,
): Promise<{ mp3: Uint8Array; engine: string }> {
  const text = sanitizeVietnameseForSpeech(rawText);
  if (!text) {
    throw new Error('Empty text for TTS');
  }

  try {
    const mp3 = await runEdgeWsTts(text, voiceId, rateOverride, pitchOverride);
    return { mp3, engine: `edge-${voiceId}` };
  } catch {
    const mp3 = await synthesizeGoogleViFallbackMp3(text);
    return { mp3, engine: 'google-vi-fallback' };
  }
}

async function runEdgeWsTts(
  text: string,
  voiceId: ThaySoVoiceId,
  rateOverride?: string,
  pitchOverride?: string,
): Promise<Uint8Array> {

  const profile = VOICE_MAP[voiceId] ?? VOICE_MAP['nam-minh'];
  const rate = rateOverride || profile.defaultRate;
  const pitch = pitchOverride || profile.defaultPitch;
  const secMsGec = await generateSecMsGec();
  const url = `${EDGE_WSS_URL}&Sec-MS-GEC=${secMsGec}&Sec-MS-GEC-Version=1-130.0.2849.68`;

  const resp = await fetch(url, {
    headers: {
      Upgrade: 'websocket',
      Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
    },
  });

  const ws = (resp as unknown as { webSocket?: WebSocket }).webSocket;
  if (!ws) {
    throw new Error(`Edge TTS WebSocket upgrade failed (HTTP ${resp.status})`);
  }

  (ws as unknown as { accept(): void }).accept();

  const requestId = crypto.randomUUID().replace(/-/g, '');
  const timestamp = new Date().toUTCString();
  const chunks: Uint8Array[] = [];

  return new Promise<Uint8Array>((resolve, reject) => {
    const timer = setTimeout(() => {
      try {
        ws.close();
      } catch {
        // ignore
      }
      reject(new Error('Edge TTS timeout'));
    }, 15_000);

    const finish = (err?: Error) => {
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // ignore
      }
      if (err) {
        reject(err);
        return;
      }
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
    };

    ws.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        if (event.data.includes('Path:turn.end')) {
          finish();
        }
        return;
      }
      const buf = new Uint8Array(event.data as ArrayBuffer);
      if (buf.byteLength < 2) return;
      const headerLen = (buf[0]! << 8) | buf[1]!;
      const audioStart = 2 + headerLen;
      if (audioStart < buf.byteLength) {
        chunks.push(buf.subarray(audioStart));
      }
    });

    ws.addEventListener('error', () => {
      finish(new Error('Edge TTS WebSocket error'));
    });

    ws.addEventListener('close', () => {
      if (chunks.length > 0) {
        finish();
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
              metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
              outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
            },
          },
        },
      });

    const ssml =
      `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='vi-VN'>` +
      `<voice name='${profile.voiceName}'>` +
      `<prosody pitch='${pitch}' rate='${rate}' volume='+0%'>${escapeXml(text)}</prosody>` +
      `</voice></speak>`;

    const ssmlMsg =
      `X-RequestId:${requestId}\r\n` +
      `Content-Type:application/ssml+xml\r\n` +
      `X-Timestamp:${timestamp}\r\n` +
      `Path:ssml\r\n\r\n` +
      ssml;

    ws.send(configMsg);
    ws.send(ssmlMsg);
  });
}
