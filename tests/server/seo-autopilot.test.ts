import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { beforeAll, describe, expect, it } from 'vitest';
import { generateSeoAssets } from '../../scripts/generate-seo-assets.mjs';
import {
  INDEXNOW_KEY,
  PRERENDER_SPA_ROUTES,
  SITE_ORIGIN,
  STATIC_SEO_GUIDES,
} from '../../scripts/seo-catalog.mjs';
import {
  auditHtmlDocument,
  buildIndexNowPayload,
  parseSitemapUrls,
  rebaseUrlToOrigin,
} from '../../scripts/seo-autopilot.mjs';

const REPO_ROOT = path.resolve(__dirname, '../..');
const DIST_DIR = path.join(REPO_ROOT, 'apps', 'web', 'dist');

describe('Automated SEO, Static Prerender, GEO (llms-full.txt) & IndexNow Pipeline', () => {
  beforeAll(() => {
    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      execFileSync(
        process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
        ['--filter', '@vanmenh/web', 'build'],
        {
          cwd: REPO_ROOT,
          stdio: 'inherit',
          shell: process.platform === 'win32',
          env: { ...process.env, NODE_ENV: 'production' },
        },
      );
    }
    // Always regenerate fresh SEO artifacts against current scripts/seo-catalog.mjs & generate-seo-assets.mjs
    generateSeoAssets({ syncPublic: false });
  });

  it('prerenders /vi/east, /en/west, and /agents with accurate lang, canonical, OG, and valid JSON-LD (zero cross-product hreflang)', () => {
    const rootHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    expect(rootHtml).not.toContain('hreflang=');

    for (const route of PRERENDER_SPA_ROUTES) {
      const html = fs.readFileSync(path.join(DIST_DIR, route.outRelPath), 'utf8');
      const expectedCanonical = `${SITE_ORIGIN}${route.routePath}`;
      expect(html).toContain(`<html lang="${route.lang}"`);
      expect(html).not.toContain('hreflang=');
      const audit = auditHtmlDocument(html, expectedCanonical);
      expect(audit.ok, `${route.routePath}: ${audit.errors.join('; ')}`).toBe(true);
      expect(audit.jsonLdCount).toBeGreaterThanOrEqual(1);
    }
  });

  it('generates /guides hub and all 6 static editorial SEO guide pages with valid Article + FAQPage + BreadcrumbList JSON-LD', () => {
    const hubHtml = fs.readFileSync(path.join(DIST_DIR, 'guides', 'index.html'), 'utf8');
    const hubAudit = auditHtmlDocument(hubHtml, `${SITE_ORIGIN}/guides`);
    expect(hubAudit.ok, `/guides: ${hubAudit.errors.join('; ')}`).toBe(true);

    for (const guide of STATIC_SEO_GUIDES) {
      const html = fs.readFileSync(path.join(DIST_DIR, 'guides', guide.slug, 'index.html'), 'utf8');
      const audit = auditHtmlDocument(html, `${SITE_ORIGIN}${guide.routePath}`);
      expect(audit.ok, `${guide.routePath}: ${audit.errors.join('; ')}`).toBe(true);
      expect(html).toContain('FAQPage');
      expect(html).toContain('BreadcrumbList');
    }
  });

  it('generates clean sitemap.xml (no cross-product hreflang), llms-full.txt, IndexNow key file, and official MCP server.json', () => {
    const sitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
    expect(sitemap).not.toContain('hreflang');
    const urls = parseSitemapUrls(sitemap);
    expect(urls).toContain(`${SITE_ORIGIN}/`);
    expect(urls).toContain(`${SITE_ORIGIN}/vi/east`);
    expect(urls).toContain(`${SITE_ORIGIN}/en/west`);
    expect(urls).toContain(`${SITE_ORIGIN}/guides`);
    expect(urls).toContain(`${SITE_ORIGIN}/guides/xem-han-tu-vi-2027`);
    expect(urls).toContain(`${SITE_ORIGIN}/llms-full.txt`);

    const payload = buildIndexNowPayload(urls);
    expect(payload.host).toBe('vanmenh-tuvi.vercel.app');
    expect(payload.key).toBe(INDEXNOW_KEY);
    expect(payload.keyLocation).toBe(`${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`);
    expect(payload.urlList.length).toBe(urls.length);

    const keyContent = fs.readFileSync(path.join(DIST_DIR, `${INDEXNOW_KEY}.txt`), 'utf8').trim();
    expect(keyContent).toBe(INDEXNOW_KEY);

    const llmsFull = fs.readFileSync(path.join(DIST_DIR, 'llms-full.txt'), 'utf8');
    expect(llmsFull).toContain('cast_ziwei_bazi_chart');
    expect(llmsFull).toContain('cast_vedic_chart');
    expect(llmsFull).toContain(`${SITE_ORIGIN}/api/mcp`);

    const serverJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'server.json'), 'utf8')) as {
      name: string;
      description: string;
      remotes: Array<{ type: string; url: string }>;
    };
    expect(serverJson.name).toBe('io.github.sovana-lab/vanmenh');
    expect(serverJson.description.length).toBeLessThanOrEqual(100);
    expect(serverJson.remotes[0]).toEqual({
      type: 'streamable-http',
      url: `${SITE_ORIGIN}/api/mcp`,
    });
    expect(rebaseUrlToOrigin(`${SITE_ORIGIN}/guides/tu-vi-nam-phai`, 'https://preview.example')).toBe(
      'https://preview.example/guides/tu-vi-nam-phai',
    );
  });

  it('vercel.json marks /guides/*, /llms-full.txt, and IndexNow key as index, follow while keeping /api/* noindex', () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const resolveHeaders = (pathname: string): Record<string, string> => {
      const out: Record<string, string> = {};
      for (const rule of cfg.headers) {
        if (new RegExp(`^${rule.source}$`).test(pathname)) {
          for (const h of rule.headers) out[h.key.toLowerCase()] = h.value;
        }
      }
      return out;
    };

    for (const p of ['/guides', '/guides/tu-vi-nam-phai', '/llms-full.txt', `/${INDEXNOW_KEY}.txt`]) {
      expect(resolveHeaders(p)['x-robots-tag'], p).toBe('index, follow');
    }
    expect(resolveHeaders('/api/mcp')['x-robots-tag']).toBe('noindex, nofollow');
  });

  it('ships a valid zero-install Antigravity plugin bundle in plugins/vanmenh/', () => {
    const pluginDir = path.join(REPO_ROOT, 'plugins', 'vanmenh');
    const manifest = JSON.parse(fs.readFileSync(path.join(pluginDir, 'plugin.json'), 'utf8')) as {
      name: string;
      version: string;
      logo: string;
      suggestedPrompts: string[];
      homepage: string;
    };
    expect(manifest.name).toBe('vanmenh');
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest.suggestedPrompts.length).toBe(3);
    expect(manifest.homepage).toBe(SITE_ORIGIN);
    expect(fs.existsSync(path.join(pluginDir, manifest.logo))).toBe(true);

    const mcpCfg = JSON.parse(fs.readFileSync(path.join(pluginDir, 'mcp_config.json'), 'utf8')) as {
      mcpServers: Record<string, { serverUrl?: string }>;
    };
    expect(mcpCfg.mcpServers.vanmenh?.serverUrl).toBe(`${SITE_ORIGIN}/api/mcp`);

    const skillMd = fs.readFileSync(path.join(pluginDir, 'skills', 'vanmenh', 'SKILL.md'), 'utf8');
    expect(skillMd).toContain('name: vanmenh');
    expect(skillMd).toContain('cast_ziwei_bazi_chart');
    expect(skillMd).toContain('cast_vedic_chart');

    const rulesMd = fs.readFileSync(path.join(pluginDir, 'rules', 'AGENTS.md'), 'utf8');
    expect(rulesMd).not.toMatch(/^---/);
    expect(rulesMd).toContain('vanmenh');
  });
});
