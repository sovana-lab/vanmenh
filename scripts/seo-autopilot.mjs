#!/usr/bin/env node
/**
 * Automated Live SEO Audit & IndexNow Submission CLI.
 * - Audits every URL in live sitemap.xml for HTTP 200, X-Robots-Tag: index, follow,
 *   canonical link accuracy, OG tags, and valid JSON-LD.
 * - Verifies /api/health remains noindex, nofollow, /brand/og-cover.png returns 200 image/png,
 *   and IndexNow key verification file matches INDEXNOW_KEY.
 * - Submits all canonical URLs to https://api.indexnow.org/indexnow (Bing, ChatGPT Search,
 *   DuckDuckGo, Yandex, Naver, Seznam) unless --audit-only is passed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY, SITE_ORIGIN } from './seo-catalog.mjs';

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const FETCH_TIMEOUT_MS = 15_000;

export function parseSitemapUrls(xml) {
  const urls = [];
  const re = /<loc>([^<]+)<\/loc>/gi;
  let match;
  while ((match = re.exec(xml)) !== null) {
    const loc = match[1].trim();
    if (loc) urls.push(loc);
  }
  return [...new Set(urls)];
}

export function buildIndexNowPayload(urls, origin = SITE_ORIGIN, key = INDEXNOW_KEY) {
  const host = new URL(origin).host;
  const filtered = urls.filter((u) => {
    try {
      return new URL(u).host === host;
    } catch {
      return false;
    }
  });
  return {
    host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList: filtered,
  };
}

export function auditHtmlDocument(html, expectedCanonical) {
  const errors = [];
  const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(html);
  if (!titleMatch || titleMatch[1].trim().length < 10) {
    errors.push('Missing or too-short <title>');
  }

  const descMatch = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html);
  if (!descMatch || descMatch[1].trim().length < 40) {
    errors.push('Missing or too-short meta description');
  }

  const canonMatch = /<link\s+rel="canonical"\s+href="([^"]*)"/i.exec(html);
  if (!canonMatch) {
    errors.push('Missing <link rel="canonical">');
  } else if (expectedCanonical && canonMatch[1].trim() !== expectedCanonical) {
    errors.push(`Canonical mismatch: got ${canonMatch[1].trim()}, expected ${expectedCanonical}`);
  }

  if (!/<meta\s+property="og:image"\s+content="https:\/\//i.test(html)) {
    errors.push('Missing og:image');
  }

  const ldRe = /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let ldCount = 0;
  let ldMatch;
  while ((ldMatch = ldRe.exec(html)) !== null) {
    ldCount += 1;
    try {
      JSON.parse(ldMatch[1]);
    } catch (err) {
      errors.push(`Invalid JSON-LD block #${ldCount}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  if (ldCount === 0) {
    errors.push('Missing JSON-LD structured data');
  }

  return { ok: errors.length === 0, errors, jsonLdCount: ldCount };
}

async function fetchWithTimeout(url, init = {}, { readText = true } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'VanMenh-SEO-Autopilot/1.0 (+https://vanmenh-tuvi.vercel.app)',
        ...(init.headers ?? {}),
      },
    });
    const text = readText ? await res.text() : '';
    return { status: res.status, headers: res.headers, text };
  } finally {
    clearTimeout(timer);
  }
}

export function rebaseUrlToOrigin(url, origin) {
  const parsed = new URL(url);
  return new URL(`${parsed.pathname}${parsed.search}`, origin).toString();
}

export async function runSeoAutopilot({
  origin = SITE_ORIGIN,
  auditOnly = false,
  key = INDEXNOW_KEY,
} = {}) {
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const isProductionOrigin = normalizedOrigin === SITE_ORIGIN;
  const results = [];
  const failures = [];

  const record = (name, ok, detail) => {
    results.push({ name, ok, detail });
    if (!ok) failures.push(`${name}: ${detail}`);
  };

  const runCheck = async (name, fn) => {
    try {
      await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      record(name, false, `Fetch/check error: ${msg}`);
    }
  };

  // 1. Fetch sitemap.xml
  let urls = [];
  await runCheck('sitemap.xml', async () => {
    const sitemapUrl = `${normalizedOrigin}/sitemap.xml`;
    const sitemapRes = await fetchWithTimeout(sitemapUrl);
    const sitemapXml = sitemapRes.text;
    urls = parseSitemapUrls(sitemapXml);
    const sitemapRobots = sitemapRes.headers.get('x-robots-tag') ?? '';
    const hasInvalidHreflang = /hreflang/i.test(sitemapXml);
    record(
      'sitemap.xml',
      sitemapRes.status === 200 && urls.length >= 10 && sitemapRobots.includes('index, follow') && !hasInvalidHreflang,
      `HTTP ${sitemapRes.status}, ${urls.length} URLs, X-Robots-Tag="${sitemapRobots}", invalidHreflang=${hasInvalidHreflang}`,
    );
  });

  // 2. Audit every URL in sitemap.xml (rebased onto target origin, preserving production canonical)
  for (const canonicalUrl of urls) {
    const pathname = new URL(canonicalUrl).pathname;
    await runCheck(pathname, async () => {
      const fetchUrl = rebaseUrlToOrigin(canonicalUrl, normalizedOrigin);
      const res = await fetchWithTimeout(fetchUrl);
      const robots = res.headers.get('x-robots-tag') ?? '';
      const ct = res.headers.get('content-type') ?? '';
      const body = res.text;
      const isHtml = ct.includes('text/html');
      const htmlCheck = isHtml ? auditHtmlDocument(body, canonicalUrl) : { ok: body.trim().length > 20, errors: [] };
      const ok = res.status === 200 && robots.includes('index, follow') && htmlCheck.ok;
      const detail = isHtml
        ? `HTTP ${res.status}, robots="${robots}", jsonLd=${htmlCheck.jsonLdCount}${htmlCheck.errors.length ? `, errors=[${htmlCheck.errors.join('; ')}]` : ''}`
        : `HTTP ${res.status}, robots="${robots}", bytes=${body.length}`;
      record(pathname, ok, detail);
    });
  }

  // 3. Verify /api/health stays noindex, nofollow
  await runCheck('/api/health (noindex guard)', async () => {
    const healthRes = await fetchWithTimeout(`${normalizedOrigin}/api/health`, {}, { readText: false });
    const healthRobots = healthRes.headers.get('x-robots-tag') ?? '';
    record(
      '/api/health (noindex guard)',
      healthRes.status === 200 && healthRobots.includes('noindex'),
      `HTTP ${healthRes.status}, X-Robots-Tag="${healthRobots}"`,
    );
  });

  // 4. Verify OG image
  await runCheck('/brand/og-cover.png', async () => {
    const ogRes = await fetchWithTimeout(`${normalizedOrigin}/brand/og-cover.png`, { method: 'HEAD' }, { readText: false });
    const ogCt = ogRes.headers.get('content-type') ?? '';
    const ogRobots = ogRes.headers.get('x-robots-tag') ?? '';
    record(
      '/brand/og-cover.png',
      ogRes.status === 200 && ogCt.includes('image/png') && ogRobots.includes('index, follow'),
      `HTTP ${ogRes.status}, ct="${ogCt}", robots="${ogRobots}"`,
    );
  });

  // 5. Verify IndexNow key file
  let keyOk = false;
  await runCheck(`/${key}.txt (IndexNow key)`, async () => {
    const keyUrl = `${normalizedOrigin}/${key}.txt`;
    const keyRes = await fetchWithTimeout(keyUrl);
    const keyBody = keyRes.text.trim();
    keyOk = keyRes.status === 200 && keyBody === key;
    record(`/${key}.txt (IndexNow key)`, keyOk, `HTTP ${keyRes.status}, match=${keyBody === key}`);
  });

  // 6. Submit to IndexNow only for production origin unless --audit-only
  let indexNowResult = { skipped: true, status: null, count: urls.length };
  if (!auditOnly && !isProductionOrigin) {
    record('IndexNow API submit', true, `Skipped for non-production origin (${normalizedOrigin})`);
  } else if (!auditOnly) {
    if (!keyOk) {
      record('IndexNow API submit', false, 'Skipped because IndexNow key file verification failed');
    } else if (urls.length === 0) {
      record('IndexNow API submit', false, 'Skipped because sitemap returned 0 URLs');
    } else {
      await runCheck('IndexNow API submit', async () => {
        const payload = buildIndexNowPayload(urls, normalizedOrigin, key);
        const submitRes = await fetchWithTimeout(INDEXNOW_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(payload),
        });
        const submitText = submitRes.text.slice(0, 200);
        const accepted = submitRes.status === 200 || submitRes.status === 202;
        indexNowResult = { skipped: false, status: submitRes.status, count: payload.urlList.length };
        record(
          'IndexNow API submit',
          accepted,
          `HTTP ${submitRes.status} for ${payload.urlList.length} URLs${submitText ? ` (${submitText})` : ''}`,
        );
      });
    }
  }

  // Write GitHub Step Summary when running in GitHub Actions
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    const lines = [
      `## VẬN MỆNH SEO Autopilot Report (${normalizedOrigin})`,
      '',
      '| Target | Status | Details |',
      '| :--- | :--- | :--- |',
      ...results.map((r) => `| \`${r.name}\` | ${r.ok ? 'PASS' : 'FAIL'} | ${r.detail.replace(/\|/g, '\\|')} |`),
      '',
    ];
    fs.appendFileSync(summaryPath, `${lines.join('\n')}\n`, 'utf8');
  }

  return { ok: failures.length === 0, results, failures, indexNow: indexNowResult };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const auditOnly = process.argv.includes('--audit-only');
  const originArg = process.argv.find((a) => a.startsWith('--origin='));
  const origin = originArg ? originArg.slice('--origin='.length).replace(/\/+$/, '') : SITE_ORIGIN;
  runSeoAutopilot({ origin, auditOnly })
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
      if (!report.ok) {
        console.error(`[seo-autopilot] FAILED (${report.failures.length} checks):`, report.failures);
        process.exit(1);
      }
      console.log(`[seo-autopilot] ALL ${report.results.length} CHECKS PASSED.`);
    })
    .catch((err) => {
      console.error('[seo-autopilot] Fatal error:', err);
      process.exit(1);
    });
}
