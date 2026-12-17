#!/usr/bin/env node
/**
 * Build-time Automated SEO, Static Prerender & GEO (llms-full.txt) Generator.
 * Runs automatically as part of `pnpm --filter @vanmenh/web build`.
 *
 * Outputs into apps/web/dist (0 new Vercel serverless functions):
 *  - Prerendered SPA HTML routes: /vi/east/index.html, /en/west/index.html, /agents/index.html
 *  - Static editorial SEO guides: /guides/index.html + /guides/<slug>/index.html (6 pages)
 *  - Clean sitemap.xml (no invalid cross-product hreflang)
 *  - Complete llms-full.txt for AI crawlers (ChatGPT, Perplexity, Claude, Gemini)
 *  - Strict build-time verification of JSON-LD validity & zero forbidden identifier leaks
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  INDEXNOW_KEY,
  OG_IMAGE_URL,
  PRERENDER_SPA_ROUTES,
  SITE_ORIGIN,
  STATIC_SEO_GUIDES,
} from './seo-catalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const PUBLIC_DIR = path.join(WEB_DIR, 'public');
const DIST_DIR = path.join(WEB_DIR, 'dist');

const FORBIDDEN_DIST_IDENTIFIERS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
  'svneph02_1900_2100.bin',
  'sovana_wasm_bg.wasm',
  'SovanaWestWasmEngine',
  'SovanaWasmEngine',
  '@sovana/',
  'sovana-kernel',
  'sovana-solver',
  'sovana-geo-time',
  '@react-three/fiber',
  '@react-three/drei',
  'sacred-sanctuary-webgl',
  'VM-CT-',
  'VM-PT-',
  'PHA_TOAI_BY_BRANCH_MOD3',
  'sourceMappingURL',
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJsonLd(obj) {
  const raw = JSON.stringify(obj, null, 2);
  // Verify round-trip parse and prevent script-tag breakout
  JSON.parse(raw);
  return raw.replace(/</g, '\\u003c');
}

function assertNoForbiddenIdentifiers(label, text) {
  for (const ident of FORBIDDEN_DIST_IDENTIFIERS) {
    if (text.includes(ident)) {
      throw new Error(`[seo-gen] Forbidden identifier "${ident}" detected in generated ${label}`);
    }
  }
}

function writeCheckedFile(absPath, content, label) {
  assertNoForbiddenIdentifiers(label, content);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content, 'utf8');
}

function replaceRequired(html, regex, replacement, label) {
  if (!regex.test(html)) {
    throw new Error(`[seo-gen] Required pattern did not match in ${label}: ${regex}`);
  }
  return html.replace(regex, () => replacement);
}

function buildPrerenderedSpaHtml(baseIndexHtml, route) {
  const canonical = `${SITE_ORIGIN}${route.routePath}`;
  const label = route.outRelPath;
  let html = baseIndexHtml;

  html = replaceRequired(html, /<html\s+lang="[^"]*"/i, `<html lang="${escapeHtml(route.lang)}"`, `${label}:lang`);
  html = replaceRequired(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`, `${label}:title`);
  html = replaceRequired(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
    `${label}:description`,
  );
  html = replaceRequired(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `${label}:canonical`,
  );
  html = replaceRequired(
    html,
    /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:locale" content="${escapeHtml(route.ogLocale)}" />`,
    `${label}:og:locale`,
  );
  html = replaceRequired(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `${label}:og:url`,
  );
  html = replaceRequired(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(route.ogTitle)}" />`,
    `${label}:og:title`,
  );
  html = replaceRequired(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    `${label}:og:description`,
  );
  html = replaceRequired(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(route.ogTitle)}" />`,
    `${label}:twitter:title`,
  );
  html = replaceRequired(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`,
    `${label}:twitter:description`,
  );
  html = replaceRequired(
    html,
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">\n${escapeJsonLd(route.jsonLd)}\n    </script>`,
    `${label}:jsonld`,
  );
  html = replaceRequired(
    html,
    /<div\s+id="root"><\/div>/i,
    `<div id="root"><noscript>${route.noscriptHtml.trim()}</noscript></div>`,
    `${label}:root`,
  );

  return html;
}

const GUIDE_BASE_CSS = `
:root{--bg:#120E0B;--surface:#1C1612;--border:#342920;--ink:#F3E9D8;--muted:#C5B69F;--accent:#A6341D;--accent-hover:#8F2A16;--gold:#E5B873}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.72;-webkit-font-smoothing:antialiased}
a{color:var(--gold);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:860px;margin:0 auto;padding:1.5rem 1.25rem 4rem}
.nav{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem;padding-bottom:1rem;border-bottom:1px solid var(--border);margin-bottom:1.75rem}
.brand{display:inline-flex;align-items:center;gap:.6rem;min-height:44px;min-width:44px;padding:.25rem .4rem;font-weight:700;letter-spacing:.08em;color:var(--ink);font-size:1rem}
.nav-links{display:flex;flex-wrap:wrap;gap:.35rem;font-size:.92rem;color:var(--muted)}
.nav-links a{display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0 .65rem;border-radius:8px}
.crumb{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem;font-size:.88rem;color:var(--muted);margin-bottom:1rem}
.crumb a{display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0 .4rem}
h1{font-size:clamp(1.75rem,3.4vw,2.4rem);line-height:1.25;margin:.25rem 0 1rem;color:#FFF7E9}
.lead{font-size:1.08rem;color:var(--muted);margin:0 0 1.75rem}
.cta-row{display:flex;flex-wrap:wrap;gap:.75rem;margin:0 0 2.5rem}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:.72rem 1.25rem;border-radius:10px;font-weight:600;font-size:.96rem}
.btn-primary{background:var(--accent);color:#FFF7E9}
.btn-primary:hover{text-decoration:none;background:var(--accent-hover)}
.btn-secondary{border:1px solid var(--border);background:var(--surface);color:var(--ink)}
.btn-secondary:hover{text-decoration:none;border-color:var(--gold)}
.card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:1.35rem 1.4rem;margin-bottom:1.2rem}
h2{font-size:1.25rem;margin:0 0 .65rem;color:#FBEAD0}
p{margin:.5rem 0 0;color:var(--ink)}
.faq-q{font-weight:700;color:#FBEAD0;margin:0 0 .35rem}
.faq-a{margin:0;color:var(--muted)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1rem;margin-top:1.5rem}
footer{margin-top:3rem;padding-top:1.25rem;border-top:1px solid var(--border);font-size:.88rem;color:var(--muted);display:flex;flex-wrap:wrap;align-items:center;gap:.75rem;justify-content:space-between}
footer a{display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0 .45rem}
`.trim();

function buildGuidePageHtml(guide, allGuides, todayIso) {
  const canonical = `${SITE_ORIGIN}${guide.routePath}`;
  const isEn = guide.lang === 'en';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: guide.h1,
        description: guide.description,
        url: canonical,
        inLanguage: guide.lang,
        datePublished: '2026-12-18',
        dateModified: todayIso,
        image: OG_IMAGE_URL,
        author: { '@type': 'Person', name: 'Nguyễn Thanh Thế' },
        publisher: {
          '@type': 'Organization',
          name: 'VẬN MỆNH · Sovana Lab',
          url: SITE_ORIGIN,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'VẬN MỆNH', item: `${SITE_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: isEn ? 'Guides' : 'Thư viện học thuật',
            item: `${SITE_ORIGIN}/guides`,
          },
          { '@type': 'ListItem', position: 3, name: guide.h1, item: canonical },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: guide.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  const related = allGuides.filter((g) => g.slug !== guide.slug).slice(0, 3);

  return `<!doctype html>
<html lang="${escapeHtml(guide.lang)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(guide.title)}</title>
    <meta name="description" content="${escapeHtml(guide.description)}" />
    <meta name="theme-color" content="#120E0B" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="icon" type="image/svg+xml" href="/brand/vanmenh-mark.svg" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="VẬN MỆNH" />
    <meta property="og:locale" content="${escapeHtml(guide.ogLocale)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(guide.title)}" />
    <meta property="og:description" content="${escapeHtml(guide.description)}" />
    <meta property="og:image" content="${escapeHtml(OG_IMAGE_URL)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(guide.title)}" />
    <meta name="twitter:description" content="${escapeHtml(guide.description)}" />
    <meta name="twitter:image" content="${escapeHtml(OG_IMAGE_URL)}" />
    <style>${GUIDE_BASE_CSS}</style>
    <script type="application/ld+json">
${escapeJsonLd(jsonLd)}
    </script>
  </head>
  <body>
    <div class="wrap">
      <nav class="nav" aria-label="Điều hướng chính">
        <a class="brand" href="/">
          <img src="/brand/vanmenh-mark.svg" width="24" height="24" alt="VẬN MỆNH" />
          <span>VẬN MỆNH</span>
        </a>
        <div class="nav-links">
          <a href="/vi/east">Tử Vi &amp; Bát Tự</a>
          <a href="/en/west">Western &amp; Vedic</a>
          <a href="/guides">Thư viện</a>
          <a href="/agents">AI &amp; MCP</a>
        </div>
      </nav>

      <div class="crumb"><a href="/">VẬN MỆNH</a> / <a href="/guides">${isEn ? 'Guides' : 'Thư viện học thuật'}</a> / ${escapeHtml(guide.slug)}</div>

      <article>
        <h1>${escapeHtml(guide.h1)}</h1>
        <p class="lead">${escapeHtml(guide.lead)}</p>

        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(guide.ctaHref)}">${escapeHtml(guide.ctaLabel)}</a>
          <a class="btn btn-secondary" href="${escapeHtml(guide.secondaryHref)}">${escapeHtml(guide.secondaryLabel)}</a>
        </div>

        ${guide.sections
          .map(
            (s) => `<section class="card">
          <h2>${escapeHtml(s.heading)}</h2>
          <p>${escapeHtml(s.body)}</p>
        </section>`,
          )
          .join('\n        ')}

        <section style="margin-top:2rem">
          <h2>${isEn ? 'Frequently Asked Questions' : 'Câu hỏi thường gặp'}</h2>
          ${guide.faqs
            .map(
              (f) => `<div class="card">
            <p class="faq-q">${escapeHtml(f.q)}</p>
            <p class="faq-a">${escapeHtml(f.a)}</p>
          </div>`,
            )
            .join('\n          ')}
        </section>

        <section style="margin-top:2rem">
          <h2>${isEn ? 'Related Guides' : 'Chuyên đề liên quan'}</h2>
          <div class="grid">
            ${related
              .map(
                (r) => `<a class="card" href="${escapeHtml(r.routePath)}" style="display:block">
              <strong style="color:#FFF7E9;display:block;margin-bottom:.35rem">${escapeHtml(r.h1)}</strong>
              <span style="font-size:.88rem;color:var(--muted)">${escapeHtml(r.description)}</span>
            </a>`,
              )
              .join('\n            ')}
          </div>
        </section>
      </article>

      <footer>
        <span>VẬN MỆNH™ · Miễn phí 100% · Hồ sơ chỉ lưu cục bộ trên trình duyệt của bạn</span>
        <span><a href="/vi/east">Lập lá số</a> · <a href="/agents">Remote MCP</a> · <a href="/llms.txt">llms.txt</a></span>
      </footer>
    </div>
  </body>
</html>
`;
}

function buildGuidesHubHtml(allGuides) {
  const canonical = `${SITE_ORIGIN}/guides`;
  const title = 'Thư Viện Học Thuật Tử Vi, Bát Tự, Chiêm Tinh & MCP | VẬN MỆNH';
  const description =
    'Tổng hợp chuyên đề hướng dẫn Tử Vi Nam Phái, Bắc Phái Phi Tinh, Toàn Thư, Bát Tự Tứ Trụ, xem hạn 2027 Đinh Mùi và tích hợp Remote MCP 17 công cụ miễn phí.';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description,
    url: canonical,
    inLanguage: ['vi', 'en'],
    hasPart: allGuides.map((g) => ({
      '@type': 'Article',
      headline: g.h1,
      url: `${SITE_ORIGIN}${g.routePath}`,
    })),
  };

  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="theme-color" content="#120E0B" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="icon" type="image/svg+xml" href="/brand/vanmenh-mark.svg" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="VẬN MỆNH" />
    <meta property="og:locale" content="vi_VN" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(OG_IMAGE_URL)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(OG_IMAGE_URL)}" />
    <style>${GUIDE_BASE_CSS}</style>
    <script type="application/ld+json">
${escapeJsonLd(jsonLd)}
    </script>
  </head>
  <body>
    <div class="wrap">
      <nav class="nav" aria-label="Điều hướng chính">
        <a class="brand" href="/">
          <img src="/brand/vanmenh-mark.svg" width="24" height="24" alt="VẬN MỆNH" />
          <span>VẬN MỆNH</span>
        </a>
        <div class="nav-links">
          <a href="/vi/east">Tử Vi &amp; Bát Tự</a>
          <a href="/en/west">Western &amp; Vedic</a>
          <a href="/agents">AI &amp; MCP</a>
        </div>
      </nav>

      <h1>Thư Viện Học Thuật Tử Vi, Bát Tự &amp; Chiêm Tinh Tất Định</h1>
      <p class="lead">${escapeHtml(description)}</p>

      <div class="cta-row">
        <a class="btn btn-primary" href="/vi/east">Mở Studio Tử Vi &amp; Bát Tự</a>
        <a class="btn btn-secondary" href="/vi/east?demo=1">Xem lá số mẫu</a>
      </div>

      <div class="grid">
        ${allGuides
          .map(
            (g) => `<a class="card" href="${escapeHtml(g.routePath)}" style="display:block">
          <h2 style="font-size:1.1rem">${escapeHtml(g.h1)}</h2>
          <p style="font-size:.92rem;color:var(--muted)">${escapeHtml(g.description)}</p>
        </a>`,
          )
          .join('\n        ')}
      </div>

      <footer>
        <span>VẬN MỆNH™ · Lịch thiên văn NASA JPL DE440s (1900–2100)</span>
        <span><a href="/sitemap.xml">Sitemap</a> · <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a></span>
      </footer>
    </div>
  </body>
</html>
`;
}

function buildSitemapXml(todayIso) {
  const entries = [
    { loc: `${SITE_ORIGIN}/`, changefreq: 'weekly', priority: '1.0' },
    ...PRERENDER_SPA_ROUTES.map((r) => ({
      loc: `${SITE_ORIGIN}${r.routePath}`,
      changefreq: r.changefreq,
      priority: r.priority,
    })),
    { loc: `${SITE_ORIGIN}/guides`, changefreq: 'weekly', priority: '0.9' },
    ...STATIC_SEO_GUIDES.map((g) => ({
      loc: `${SITE_ORIGIN}${g.routePath}`,
      changefreq: 'weekly',
      priority: '0.85',
    })),
    { loc: `${SITE_ORIGIN}/llms.txt`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/llms-full.txt`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/skill.md`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/.well-known/mcp.json`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/openapi.json`, changefreq: 'weekly', priority: '0.8' },
  ];

  const urlsXml = entries
    .map(
      (e) => `  <url>
    <loc>${escapeHtml(e.loc)}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`;
}

function buildLlmsFullTxt() {
  const mcpRaw = fs.readFileSync(path.join(PUBLIC_DIR, '.well-known', 'mcp.json'), 'utf8');
  const mcpDoc = JSON.parse(mcpRaw);
  const toolsMd = (mcpDoc.tools ?? [])
    .map((t) => `- \`${t.name}\` (${t.category ?? 'core'}): ${t.summary ?? t.title ?? ''}`)
    .join('\n');
  const promptsMd = (mcpDoc.prompts ?? [])
    .map((p) => `- \`${p.name}\`: ${p.description ?? ''}`)
    .join('\n');
  const guidesMd = STATIC_SEO_GUIDES.map((g) => {
    const secs = g.sections.map((s) => `### ${s.heading}\n${s.body}`).join('\n\n');
    const faqs = g.faqs.map((f) => `- **Q:** ${f.q}\n  **A:** ${f.a}`).join('\n');
    return `## ${g.h1}\nURL: ${SITE_ORIGIN}${g.routePath}\n\n${g.lead}\n\n${secs}\n\n### FAQ\n${faqs}`;
  }).join('\n\n---\n\n');

  return `# VẬN MỆNH — Complete Knowledge & AI-Agent Reference (llms-full.txt)

> Free, zero-login, ad-free deterministic Eastern & Western astrology platform and 17-tool Remote MCP Server powered by NASA JPL DE440s ephemeris (1900–2100).
> Website: ${SITE_ORIGIN}
> East Studio (Vietnamese Zi Wei Dou Shu & BaZi): ${SITE_ORIGIN}/vi/east
> West Studio (Western & Vedic Jyotish): ${SITE_ORIGIN}/en/west
> Guides Hub: ${SITE_ORIGIN}/guides
> AI Agents & MCP Setup: ${SITE_ORIGIN}/agents
> Hosted Remote MCP Endpoint (Streamable HTTP 2025-06-18): ${SITE_ORIGIN}/api/mcp

## Hosted Remote MCP Tools (17 Tools · Zero Auth · Read-Only)
${toolsMd}

## Canonical MCP Prompts (6 Guided Workflows)
${promptsMd}

## Static Machine-Readable Discovery Files
- Sitemap XML: ${SITE_ORIGIN}/sitemap.xml
- Robots.txt: ${SITE_ORIGIN}/robots.txt
- Concise LLM Index: ${SITE_ORIGIN}/llms.txt
- Agent Skill Blueprint: ${SITE_ORIGIN}/skill.md
- MCP Discovery JSON: ${SITE_ORIGIN}/.well-known/mcp.json
- OpenAPI 3.1 Spec: ${SITE_ORIGIN}/openapi.json

---

${guidesMd}
`;
}

export function generateSeoAssets({ syncPublic = false } = {}) {
  const baseIndexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(baseIndexPath)) {
    throw new Error(`[seo-gen] Missing Vite build output: ${baseIndexPath}`);
  }
  const baseIndexHtml = fs.readFileSync(baseIndexPath, 'utf8');
  const todayIso = new Date().toISOString().slice(0, 10);

  let generatedCount = 0;

  // 1. Prerendered SPA routes
  for (const route of PRERENDER_SPA_ROUTES) {
    const html = buildPrerenderedSpaHtml(baseIndexHtml, route);
    writeCheckedFile(path.join(DIST_DIR, route.outRelPath), html, route.outRelPath);
    generatedCount += 1;
  }

  // 2. Static SEO Guides Hub + 6 editorial guide pages
  writeCheckedFile(
    path.join(DIST_DIR, 'guides', 'index.html'),
    buildGuidesHubHtml(STATIC_SEO_GUIDES),
    'guides/index.html',
  );
  generatedCount += 1;

  for (const guide of STATIC_SEO_GUIDES) {
    const html = buildGuidePageHtml(guide, STATIC_SEO_GUIDES, todayIso);
    writeCheckedFile(
      path.join(DIST_DIR, 'guides', guide.slug, 'index.html'),
      html,
      `guides/${guide.slug}/index.html`,
    );
    generatedCount += 1;
  }

  // 3. Sitemap XML (zero invalid cross-product hreflang)
  const sitemapXml = buildSitemapXml(todayIso);
  writeCheckedFile(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'sitemap.xml');
  if (syncPublic) {
    writeCheckedFile(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'public/sitemap.xml');
  }

  // 4. Complete GEO llms-full.txt
  const llmsFull = buildLlmsFullTxt();
  writeCheckedFile(path.join(DIST_DIR, 'llms-full.txt'), llmsFull, 'llms-full.txt');

  // 5. Verify IndexNow verification key file exists in dist
  const indexNowPath = path.join(DIST_DIR, `${INDEXNOW_KEY}.txt`);
  if (!fs.existsSync(indexNowPath) || fs.readFileSync(indexNowPath, 'utf8').trim() !== INDEXNOW_KEY) {
    writeCheckedFile(indexNowPath, INDEXNOW_KEY, `${INDEXNOW_KEY}.txt`);
  }

  return { generatedCount, todayIso, sitemapUrls: 1 + PRERENDER_SPA_ROUTES.length + 1 + STATIC_SEO_GUIDES.length + 5 };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const syncPublic = process.argv.includes('--sync-public');
  const res = generateSeoAssets({ syncPublic });
  console.log(
    `[seo-gen] Generated ${res.generatedCount} static/prerendered HTML pages, sitemap.xml (${res.sitemapUrls} URLs), llms-full.txt, and IndexNow key.`,
  );
}
