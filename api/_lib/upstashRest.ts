export const DEFAULT_UPSTASH_TIMEOUT_MS = 1500;

export interface UpstashRestConfig {
  readonly url: string;
  readonly token: string;
  readonly timeoutMs: number;
}

export interface UpstashPipelineItemResult {
  readonly result?: unknown;
  readonly error?: string;
}

export interface UpstashCallOptions {
  readonly timeoutMs?: number | undefined;
  readonly timeoutEnvKey?: string | undefined;
  readonly fetchImpl?: typeof globalThis.fetch | undefined;
}

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed > 0) return parsed;
  return fallback;
}

export function getUpstashRestConfig(
  timeoutEnvKey?: string,
  defaultTimeoutMs: number = DEFAULT_UPSTASH_TIMEOUT_MS,
): UpstashRestConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return null;
  }
  if (parsedUrl.protocol !== 'https:') {
    return null;
  }

  const fallbackTimeout =
    Number.isFinite(defaultTimeoutMs) && defaultTimeoutMs > 0
      ? Math.floor(defaultTimeoutMs)
      : DEFAULT_UPSTASH_TIMEOUT_MS;
  const timeoutMs = readPositiveIntEnv(
    timeoutEnvKey ?? 'UPSTASH_REDIS_TIMEOUT_MS',
    fallbackTimeout,
  );
  return {
    url: url.replace(/\/+$/, ''),
    token,
    timeoutMs,
  };
}

export function isUpstashConfigured(): boolean {
  return getUpstashRestConfig() !== null;
}

export async function upstashPipeline(
  commands: ReadonlyArray<readonly (string | number)[]>,
  options?: UpstashCallOptions,
): Promise<UpstashPipelineItemResult[] | null> {
  const config = getUpstashRestConfig(
    options?.timeoutEnvKey,
    options?.timeoutMs ?? DEFAULT_UPSTASH_TIMEOUT_MS,
  );
  if (!config) return null;
  if (commands.length === 0) return [];

  const timeoutMs =
    typeof options?.timeoutMs === 'number' &&
    Number.isFinite(options.timeoutMs) &&
    options.timeoutMs > 0
      ? Math.floor(options.timeoutMs)
      : config.timeoutMs;

  const fetchFn = options?.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetchFn(`${config.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
    });

    if (!resp.ok) {
      return null;
    }

    const payload = (await resp.json()) as unknown;
    if (!Array.isArray(payload) || payload.length < 1) {
      return null;
    }

    const results: UpstashPipelineItemResult[] = [];
    for (const item of payload) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return null;
      }
      const record = item as { result?: unknown; error?: unknown };
      const entry: { result?: unknown; error?: string } = {};
      if ('result' in record) {
        entry.result = record.result;
      }
      if (typeof record.error === 'string') {
        entry.error = record.error;
      } else if (record.error !== undefined) {
        entry.error = String(record.error);
      }
      results.push(entry);
    }

    return results;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function upstashGet(
  key: string,
  options?: UpstashCallOptions,
): Promise<{ ok: boolean; value: string | null }> {
  const res = await upstashPipeline([['GET', key]], options);
  const first = res?.[0];
  if (!first || first.error !== undefined) {
    return { ok: false, value: null };
  }
  const raw = first.result;
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }
  return { ok: true, value: typeof raw === 'string' ? raw : String(raw) };
}

export async function upstashSetEx(
  key: string,
  ttlSeconds: number,
  value: string,
  options?: UpstashCallOptions,
): Promise<boolean> {
  if (!Number.isFinite(ttlSeconds) || Math.floor(ttlSeconds) <= 0) {
    return false;
  }
  const ttl = Math.floor(ttlSeconds);
  const res = await upstashPipeline([['SET', key, value, 'EX', ttl]], options);
  const first = res?.[0];
  return Boolean(first && first.error === undefined && first.result !== undefined);
}

export async function upstashIncrWithExpire(
  key: string,
  ttlSeconds: number,
  options?: UpstashCallOptions,
): Promise<{ ok: boolean; count: number | null }> {
  if (!Number.isFinite(ttlSeconds) || Math.floor(ttlSeconds) <= 0) {
    return { ok: false, count: null };
  }
  const ttl = Math.floor(ttlSeconds);
  const res = await upstashPipeline(
    [
      ['INCR', key],
      ['EXPIRE', key, ttl],
    ],
    options,
  );
  const first = res?.[0];
  const second = res?.[1];
  if (!first || first.error !== undefined || second?.error !== undefined) {
    return { ok: false, count: null };
  }
  const count = Number(first.result);
  if (!Number.isInteger(count) || count < 1) {
    return { ok: false, count: null };
  }
  return { ok: true, count };
}
