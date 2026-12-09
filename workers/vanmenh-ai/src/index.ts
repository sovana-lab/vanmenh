import { sanitizeVietnameseForSpeech, synthesizeEdgeTtsMp3, type ThaySoVoiceId } from './edgeTts';

interface AiBinding {
  run(
    model: string,
    input: {
      messages?: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
      max_tokens?: number;
      temperature?: number;
      stream?: boolean;
    },
  ): Promise<unknown>;
}

interface Env {
  AI: AiBinding;
  ALLOWED_ORIGINS?: string;
}

interface SynthesizeRequest {
  chartSummary: string;
  focusTopic?: string;
  question?: string;
  tone?: 'thay-so' | 'chuyen-gia';
}

interface TtsRequest {
  text: string;
  voice?: ThaySoVoiceId;
  rate?: string;
  pitch?: string;
}

const MODEL_CANDIDATES = [
  '@cf/qwen/qwen3-30b-a3b-fp8',
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/google/gemma-3-12b-it',
] as const;

const SYSTEM_PROMPT_THAY_SO = `Bạn là một bậc Thầy Số Tử Vi Đẩu Số Nam Phái uyên bác, điềm đạm, thấu hiểu đời sống hiện đại.
QUY TẮC BẮT BUỘC (0-HALLUCINATION):
1. CHỈ sử dụng đúng các sao chính tinh, phụ tinh, Vòng Thái Tuế, Tứ Hóa, Đại Hạn, Lưu Niên và dữ kiện có trong [DỮ LIỆU LÁ SỐ] người dùng cung cấp. TUYỆT ĐỐI KHÔNG tự bịa thêm sao hoặc tự an lại cung.
2. Trả lời bằng tiếng Việt tự nhiên, sâu sắc, ấm áp, tránh phán định mê tín hay dọa nạt; luôn gắn cách cục sao với tâm lý và hành động thực tế.
3. Cấu trúc rõ ràng đúng 3 phần ngắn gọn (tổng khoảng 220–320 từ để vừa đọc vừa nghe giọng nói mượt mà):
   - **Cốt cách & Tâm điểm**: 2–3 câu khái quát bản chất lá số hoặc cung đang xét.
   - **Giải mã cách cục & Sao chiếu**: Liên kết chính tinh, phụ tinh (Thái Tuế, Bạch Hổ, Hóa Kỵ, Lộc Tồn, v.v. nếu có trong dữ liệu) với thực tế công việc, tài chính, tình cảm.
   - **Lời khuyên hành động**: 3 gạch đầu dòng ngắn, cụ thể nên làm và nên tránh.`;

const SYSTEM_PROMPT_CHUYEN_GIA = `Bạn là chuyên gia phân tích Tử Vi Đẩu Số & Bát Tự theo phương pháp học thuật hiện đại, khách quan, súc tích.
QUY TẮC BẮT BUỘC (0-HALLUCINATION):
1. CHỈ trích dẫn đúng sao, cung, Tứ Hóa, Đại Hạn, Lưu Niên có trong [DỮ LIỆU LÁ SỐ]. Không bịa thêm bất kỳ sao nào.
2. Viết tiếng Việt chuẩn xác, mạch lạc, tổng 220–320 từ gồm 3 mục:
   - **Nhận định cốt lõi**
   - **Phân tích cấu trúc sao & Tam Phương Tứ Chính**
   - **Chiến lược ứng xử thực tế (3 điểm)**`;

// Lightweight per-isolate rate limiter (25 requests / 10 minutes per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, limit = 25, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    if (rateBuckets.size > 2000) rateBuckets.clear();
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isAllowed =
    !origin ||
    allowed.includes('*') ||
    allowed.includes(origin) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

  return {
    'Access-Control-Allow-Origin': isAllowed ? origin || '*' : 'https://vanmenh.app',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function extractAiText(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const obj = raw as Record<string, unknown>;
  if (typeof obj.response === 'string') return obj.response;
  const choices = obj.choices as Array<{ message?: { content?: string } }> | undefined;
  const content = choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  return '';
}

function stripThinkTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

async function handleSynthesize(
  request: Request,
  env: Env,
  cors: Record<string, string>,
): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!checkRateLimit(ip)) {
    return Response.json(
      { ok: false, error: 'Bạn đã hỏi quá nhanh, vui lòng chờ vài phút rồi thử lại.' },
      { status: 429, headers: cors },
    );
  }

  let body: SynthesizeRequest;
  try {
    body = (await request.json()) as SynthesizeRequest;
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400, headers: cors });
  }

  const chartSummary = String(body.chartSummary ?? '').trim().slice(0, 6000);
  if (!chartSummary) {
    return Response.json({ ok: false, error: 'Missing chartSummary' }, { status: 400, headers: cors });
  }

  const focusTopic = String(body.focusTopic ?? 'Tổng quan toàn lá số').trim().slice(0, 160);
  const question = String(body.question ?? '').trim().slice(0, 400);
  const tone = body.tone === 'chuyen-gia' ? 'chuyen-gia' : 'thay-so';

  const cacheKeyHash = await sha256Hex(JSON.stringify({ v: 1, chartSummary, focusTopic, question, tone }));
  const cacheUrl = new URL(`https://cache.vanmenh.internal/ai/synthesize/${cacheKeyHash}`);
  const cache = (caches as unknown as { default?: Cache }).default;

  if (cache) {
    const hit = await cache.match(cacheUrl);
    if (hit) {
      const headers = new Headers(hit.headers);
      for (const [k, v] of Object.entries(cors)) headers.set(k, v);
      headers.set('X-VanMenh-Cache', 'HIT');
      return new Response(hit.body, { status: hit.status, headers });
    }
  }

  const userPrompt = [
    `[CHỦ ĐỀ LUẬN GIẢI]: ${focusTopic}`,
    question ? `[CÂU HỎI CỤ THỂ]: ${question}` : '',
    `[DỮ LIỆU LÁ SỐ]:\n${chartSummary}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const systemPrompt = tone === 'chuyen-gia' ? SYSTEM_PROMPT_CHUYEN_GIA : SYSTEM_PROMPT_THAY_SO;

  let text = '';
  let usedModel = '';
  let lastError = '';

  for (const model of MODEL_CANDIDATES) {
    try {
      const raw = await env.AI.run(model, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 780,
        temperature: 0.45,
      });
      const cleaned = stripThinkTags(extractAiText(raw));
      if (cleaned.length >= 40) {
        text = cleaned;
        usedModel = model;
        break;
      }
      lastError = `Empty response from ${model}`;
    } catch (err) {
      lastError = `${model}: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  if (!text) {
    return Response.json(
      { ok: false, error: 'AI tạm thời bận, vui lòng dùng bản luận giải tất định.', detail: lastError },
      { status: 503, headers: cors },
    );
  }

  const speechText = sanitizeVietnameseForSpeech(text, 1200);
  const payload = JSON.stringify({
    ok: true,
    model: usedModel,
    tone,
    focusTopic,
    readingMarkdown: text,
    speechText,
  });

  const resp = new Response(payload, {
    status: 200,
    headers: {
      ...cors,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
      'X-VanMenh-Cache': 'MISS',
    },
  });

  if (cache) {
    await cache.put(cacheUrl, resp.clone());
  }

  return resp;
}

async function handleTts(
  request: Request,
  cors: Record<string, string>,
): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!checkRateLimit(`tts:${ip}`, 35, 10 * 60_000)) {
    return Response.json(
      { ok: false, error: 'Bạn đã tạo giọng đọc quá nhanh, vui lòng thử lại sau ít phút.' },
      { status: 429, headers: cors },
    );
  }

  let body: TtsRequest;
  try {
    body = (await request.json()) as TtsRequest;
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400, headers: cors });
  }

  const speechText = sanitizeVietnameseForSpeech(String(body.text ?? ''), 1200);
  if (!speechText) {
    return Response.json({ ok: false, error: 'Missing text' }, { status: 400, headers: cors });
  }

  const voice: ThaySoVoiceId = body.voice === 'hoai-my' ? 'hoai-my' : 'nam-minh';
  const rate = typeof body.rate === 'string' ? body.rate : undefined;
  const pitch = typeof body.pitch === 'string' ? body.pitch : undefined;

  const cacheKeyHash = await sha256Hex(JSON.stringify({ v: 1, speechText, voice, rate, pitch }));
  const cacheUrl = new URL(`https://cache.vanmenh.internal/ai/tts/${cacheKeyHash}.mp3`);
  const cache = (caches as unknown as { default?: Cache }).default;

  if (cache) {
    const hit = await cache.match(cacheUrl);
    if (hit) {
      const headers = new Headers(hit.headers);
      for (const [k, v] of Object.entries(cors)) headers.set(k, v);
      headers.set('X-VanMenh-Cache', 'HIT');
      return new Response(hit.body, { status: hit.status, headers });
    }
  }

  try {
    const { mp3, engine } = await synthesizeEdgeTtsMp3(speechText, voice, rate, pitch);
    const resp = new Response(mp3, {
      status: 200,
      headers: {
        ...cors,
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=604800',
        'X-VanMenh-Cache': 'MISS',
        'X-VanMenh-Tts-Engine': engine,
      },
    });
    if (cache) {
      await cache.put(cacheUrl, resp.clone());
    }
    return resp;
  } catch (err) {
    return Response.json(
      {
        ok: false,
        error: 'Giọng đọc trực tuyến tạm bận, trình duyệt sẽ dùng giọng đọc dự phòng.',
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 503, headers: cors },
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = buildCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    if (url.pathname === '/health' && request.method === 'GET') {
      return Response.json(
        {
          ok: true,
          service: 'vanmenh-ai',
          models: MODEL_CANDIDATES,
          tts: ['nam-minh (vi-VN-NamMinhNeural)', 'hoai-my (vi-VN-HoaiMyNeural)'],
        },
        { headers: cors },
      );
    }

    if (url.pathname === '/ai/synthesize' && request.method === 'POST') {
      return handleSynthesize(request, env, cors);
    }

    if (url.pathname === '/ai/tts' && request.method === 'POST') {
      return handleTts(request, cors);
    }

    return Response.json({ ok: false, error: 'Not found' }, { status: 404, headers: cors });
  },
};
