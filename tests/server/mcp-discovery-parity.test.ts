import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { MCP_PROMPTS, REMOTE_MCP_TOOLS, RESOURCE_TEMPLATES } from '../../api/_lib/mcp/registry';

const REPO_ROOT = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'apps', 'web', 'public');
const AGENTS_PAGE_PATH = path.join(REPO_ROOT, 'apps', 'web', 'src', 'components', 'AgentsGuidePage.tsx');

const FORBIDDEN_PUBLIC_JSON_SUBSTRINGS = [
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
  'engineBridge',
  'locationSearch',
] as const;

function sorted(values: readonly string[]): string[] {
  return [...values].sort((a, b) => a.localeCompare(b));
}

function parseSemver(version: string): [number, number, number] {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!m) throw new Error(`Invalid semver: ${version}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareSemver(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i += 1) {
    if (a[i]! !== b[i]!) return a[i]! - b[i]!;
  }
  return 0;
}

describe('Remote MCP v2 Static Discoverability, Exemptions & Registry Parity', () => {
  const registryToolNames = REMOTE_MCP_TOOLS.map((t) => t.name);
  const registryTemplateUris = RESOURCE_TEMPLATES.map((t) => t.uriTemplate);
  const registryPromptNames = MCP_PROMPTS.map((p) => p.name);

  it('package.json version matches api/health.ts APP_VERSION', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as {
      version: string;
    };
    const healthSrc = fs.readFileSync(path.join(REPO_ROOT, 'api', 'health.ts'), 'utf8');
    const match = /const\s+APP_VERSION\s*=\s*'([^']+)'/.exec(healthSrc);
    expect(match?.[1]).toBe(pkg.version);
    expect(pkg.version).toBe('1.0.0');
  });

  it('registry exposes the locked 17 tools, 2 resource templates, and 6 prompts', () => {
    expect(registryToolNames).toHaveLength(17);
    expect(new Set(registryToolNames).size).toBe(17);
    expect(registryTemplateUris).toEqual(['vanmenh://excerpts/{id}', 'vanmenh://rules/{id}']);
    expect(sorted(registryPromptNames)).toEqual(
      sorted([
        'read_full_chart_vi',
        'unknown_hour_triage',
        'compare_relationship_hopban',
        'annual_timing_review',
        'western_vedic_timing',
        'trach_nhat_date_picker',
      ]),
    );
  });

  it('apps/web/public/.well-known/mcp.json matches registry 100% and contains zero forbidden identifiers', () => {
    const raw = fs.readFileSync(path.join(PUBLIC_DIR, '.well-known', 'mcp.json'), 'utf8');
    for (const forbidden of FORBIDDEN_PUBLIC_JSON_SUBSTRINGS) {
      expect(raw.includes(forbidden), `.well-known/mcp.json must not contain ${forbidden}`).toBe(false);
    }

    const doc = JSON.parse(raw) as {
      name: string;
      version: string;
      endpoint: string;
      transport: string;
      protocolVersion: string;
      supportedProtocolVersions: string[];
      tools: Array<{ name: string }>;
      resourceTemplates: Array<{ uriTemplate: string }>;
      prompts: Array<{ name: string }>;
    };

    expect(doc.name).toBe('sovana-vanmenh-mcp');
    expect(doc.version).toBe('2.0.1');
    expect(doc.endpoint).toBe('https://vanmenh-tuvi.vercel.app/api/mcp');
    expect(doc.transport).toBe('streamable-http');
    expect(doc.protocolVersion).toBe('2025-06-18');
    expect(doc.supportedProtocolVersions).toEqual(['2025-06-18']);

    expect(sorted(doc.tools.map((t) => t.name))).toEqual(sorted(registryToolNames));
    expect(sorted(doc.resourceTemplates.map((r) => r.uriTemplate))).toEqual(sorted(registryTemplateUris));
    expect(sorted(doc.prompts.map((p) => p.name))).toEqual(sorted(registryPromptNames));
  });

  it('apps/web/public/openapi.json is valid OpenAPI 3.1 covering all endpoints, matches registry 100%, and contains zero forbidden identifiers', () => {
    const raw = fs.readFileSync(path.join(PUBLIC_DIR, 'openapi.json'), 'utf8');
    for (const forbidden of FORBIDDEN_PUBLIC_JSON_SUBSTRINGS) {
      expect(raw.includes(forbidden), `openapi.json must not contain ${forbidden}`).toBe(false);
    }

    const spec = JSON.parse(raw) as {
      openapi: string;
      paths: Record<string, unknown>;
      components: {
        schemas: {
          McpToolName: { enum: string[] };
          McpResourceTemplateUri: { enum: string[] };
          McpPromptName: { enum: string[] };
        };
      };
    };

    expect(spec.openapi).toMatch(/^3\.1\./);
    for (const requiredPath of [
      '/api/mcp',
      '/api/agent',
      '/api/west/natal',
      '/api/west/transits',
      '/api/west/synastry',
      '/api/west/vedic',
      '/api/hop-ban',
      '/api/trach-nhat',
    ]) {
      expect(spec.paths[requiredPath], `openapi.json missing path ${requiredPath}`).toBeDefined();
    }

    expect(sorted(spec.components.schemas.McpToolName.enum)).toEqual(sorted(registryToolNames));
    expect(sorted(spec.components.schemas.McpResourceTemplateUri.enum)).toEqual(sorted(registryTemplateUris));
    expect(sorted(spec.components.schemas.McpPromptName.enum)).toEqual(sorted(registryPromptNames));
  });

  it('llms.txt and skill.md feature Hosted Remote MCP (/api/mcp + /.well-known/mcp.json) ahead of Local Stdio and match registry 100%', () => {
    for (const filename of ['llms.txt', 'skill.md'] as const) {
      const content = fs.readFileSync(path.join(PUBLIC_DIR, filename), 'utf8');
      expect(content, `${filename} must mention /api/mcp`).toContain('https://vanmenh-tuvi.vercel.app/api/mcp');
      expect(content, `${filename} must mention /.well-known/mcp.json`).toContain('/.well-known/mcp.json');
      expect(content, `${filename} must mention /openapi.json`).toContain('/openapi.json');
      expect(content, `${filename} must mention protocol 2025-06-18`).toContain('2025-06-18');
      expect(content, `${filename} must mention npx -y sovana-mcp`).toContain('npx -y sovana-mcp');

      const remoteIdx = content.indexOf('https://vanmenh-tuvi.vercel.app/api/mcp');
      const localIdx = content.indexOf('npx -y sovana-mcp');
      expect(remoteIdx, `${filename} must place Remote MCP before Local Stdio`).toBeGreaterThan(-1);
      expect(localIdx, `${filename} must include Local Stdio`).toBeGreaterThan(-1);
      expect(remoteIdx, `${filename} must feature Remote MCP ahead of Local Stdio`).toBeLessThan(localIdx);

      for (const toolName of registryToolNames) {
        expect(content, `${filename} missing tool ${toolName}`).toContain(toolName);
      }
      for (const uri of registryTemplateUris) {
        expect(content, `${filename} missing resource template ${uri}`).toContain(uri);
      }
      for (const promptName of registryPromptNames) {
        expect(content, `${filename} missing prompt ${promptName}`).toContain(promptName);
      }
    }
  });

  it('sitemap.xml includes /.well-known/mcp.json and /openapi.json', () => {
    const sitemap = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://vanmenh-tuvi.vercel.app/.well-known/mcp.json');
    expect(sitemap).toContain('https://vanmenh-tuvi.vercel.app/openapi.json');
  });

  it('AgentsGuidePage.tsx presents Track 1 Remote MCP + Track 2 Local Stdio, matches registry 100%, and stays security-clean', () => {
    const pageSrc = fs.readFileSync(AGENTS_PAGE_PATH, 'utf8');
    expect(pageSrc).toContain('https://vanmenh-tuvi.vercel.app/api/mcp');
    expect(pageSrc).toContain('/.well-known/mcp.json');
    expect(pageSrc).toContain('/openapi.json');
    expect(pageSrc).toContain('2025-06-18');
    expect(pageSrc).toContain('npx -y sovana-mcp');
    expect(pageSrc).not.toMatch(/backdrop-filter|backdrop-blur/i);

    for (const forbidden of FORBIDDEN_PUBLIC_JSON_SUBSTRINGS) {
      expect(pageSrc.includes(forbidden), `AgentsGuidePage.tsx must not contain ${forbidden}`).toBe(false);
    }
    for (const toolName of registryToolNames) {
      expect(pageSrc, `AgentsGuidePage.tsx missing tool ${toolName}`).toContain(toolName);
    }
    for (const uri of registryTemplateUris) {
      expect(pageSrc, `AgentsGuidePage.tsx missing resource template ${uri}`).toContain(uri);
    }
    for (const promptName of registryPromptNames) {
      expect(pageSrc, `AgentsGuidePage.tsx missing prompt ${promptName}`).toContain(promptName);
    }
  });

  it('vercel.json exempts /.well-known/mcp.json and /openapi.json from SPA rewrite and serves JSON + CORS headers', () => {
    const vercelCfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8')) as {
      rewrites: Array<{ source: string; destination: string }>;
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };

    const spaRewrite = vercelCfg.rewrites[0]!;
    expect(spaRewrite.destination).toBe('/index.html');
    const spaRegex = new RegExp(`^${spaRewrite.source}$`);
    expect(spaRegex.test('/.well-known/mcp.json')).toBe(false);
    expect(spaRegex.test('/openapi.json')).toBe(false);
    expect(spaRegex.test('/agents')).toBe(true);
    expect(spaRegex.test('/some-client-route')).toBe(true);

    for (const discoveryPath of ['/.well-known/mcp.json', '/openapi.json'] as const) {
      const rule = vercelCfg.headers.find((h) => h.source === discoveryPath);
      expect(rule, `vercel.json missing headers rule for ${discoveryPath}`).toBeDefined();
      const map = Object.fromEntries(rule!.headers.map((h) => [h.key.toLowerCase(), h.value]));
      expect(map['content-type']).toBe('application/json; charset=utf-8');
      expect(map['access-control-allow-origin']).toBe('*');
      expect(map['cache-control']).toBe('public, max-age=3600');
    }
  });

  it('sw.js exempts /.well-known/mcp.json and /openapi.json in NON_HTML_DISCOVERY_EXACT and bumps CACHE_NAME beyond v0.8.0', async () => {
    const swSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf8');
    expect(swSrc).toContain("'/.well-known/mcp.json'");
    expect(swSrc).toContain("'/openapi.json'");

    const cacheMatch = /const\s+CACHE_NAME\s*=\s*['"]vanmenh-shell-v(\d+\.\d+\.\d+)['"]/.exec(swSrc);
    expect(cacheMatch, 'sw.js must declare semver vanmenh-shell-vX.Y.Z CACHE_NAME').not.toBeNull();
    expect(compareSemver(parseSemver(cacheMatch![1]!), [0, 8, 0])).toBeGreaterThan(0);

    const listeners = new Map<string, (e: any) => void>();
    const sandbox: Record<string, unknown> = {
      URL,
      Response,
      Headers,
      Set,
      Promise,
      fetch: async () => {
        throw new Error('OFFLINE');
      },
      caches: {
        open: async () => ({ match: async () => undefined, put: async () => {} }),
        keys: async () => [],
        delete: async () => true,
      },
    };
    sandbox.self = {
      location: { origin: 'https://vanmenh-tuvi.vercel.app' },
      addEventListener: (name: string, fn: (e: any) => void) => listeners.set(name, fn),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    };
    vm.runInNewContext(swSrc, sandbox);
    const onFetch = listeners.get('fetch')!;

    for (const discoveryPath of ['/.well-known/mcp.json', '/openapi.json']) {
      for (const mode of ['navigate', 'cors'] as const) {
        let intercepted = false;
        onFetch({
          request: { method: 'GET', url: `https://vanmenh-tuvi.vercel.app${discoveryPath}`, mode },
          respondWith: () => {
            intercepted = true;
          },
        });
        expect(intercepted, `sw.js must NOT intercept ${mode} ${discoveryPath}`).toBe(false);
      }
    }
  });
});
