import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import mcpHandler from '../api/agent.js';
import { ensureServerDataReady } from '../api/_lib/data.js';
import { executeMcpTool } from '../api/_lib/mcp/handlers.js';
import {
  ALL_MCP_QIMEN_INTENTS,
  NON_MEDICAL_QIMEN_DISCLAIMER_VI,
  type McpQimenClassicalAnalysis,
} from '../api/_lib/mcp/qimenMcpIntents.js';
import {
  MCP_ENDPOINT_URL,
  MCP_PROMPTS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_SUPPORTED_PROTOCOL_VERSIONS,
  REMOTE_MCP_TOOLS,
  RESOURCE_TEMPLATES,
  getPromptMessages,
} from '../api/_lib/mcp/registry.js';
import { renderMcpToolMarkdown } from '../api/_lib/mcp/renderers.js';
import { resetRateLimitStore } from '../api/_lib/rateLimit.js';

const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'apps', 'web', 'public');
const API_DIR = path.join(REPO_ROOT, 'api');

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

// Strictly synthetic non-PII fixtures only
const SYNTHETIC_BIRTH_A = {
  name: 'Alpha Fixture',
  date: '1996-05-15',
  time: '14:30',
  gender: 'female' as const,
  location: 'Hà Nội',
};

const SYNTHETIC_BIRTH_B = {
  name: 'Beta Fixture',
  date: '1994-11-20',
  time: '09:15',
  gender: 'male' as const,
  location: 'TP. Hồ Chí Minh',
};

function collectNonLibApiRoutes(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_lib') continue;
      collectNonLibApiRoutes(full, acc);
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      acc.push(path.relative(REPO_ROOT, full).replace(/\\/g, '/'));
    }
  }
  return acc.sort((a, b) => a.localeCompare(b));
}

describe('Track VM-6: Remote MCP v2 & Machine Discovery Completeness Parity', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  const mcpJsonRaw = fs.readFileSync(path.join(PUBLIC_DIR, '.well-known', 'mcp.json'), 'utf8');
  const openApiRaw = fs.readFileSync(path.join(PUBLIC_DIR, 'openapi.json'), 'utf8');
  const llmsTxt = fs.readFileSync(path.join(PUBLIC_DIR, 'llms.txt'), 'utf8');
  const skillMd = fs.readFileSync(path.join(PUBLIC_DIR, 'skill.md'), 'utf8');
  const vercelJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8')) as {
    rewrites: Array<{ source: string; destination: string }>;
  };

  const mcpJson = JSON.parse(mcpJsonRaw) as {
    schemaVersion: string;
    name: string;
    version: string;
    endpoint: string;
    transport: string;
    protocolVersion: string;
    supportedProtocolVersions: string[];
    servers: Array<{ id: string; repository?: string; url?: string; command?: string }>;
    tools: Array<{
      name: string;
      title: string;
      category: string;
      summary: string;
      annotations: {
        readOnlyHint: boolean;
        destructiveHint: boolean;
        idempotentHint: boolean;
        openWorldHint: boolean;
      };
    }>;
    resourceTemplates: Array<{ uriTemplate: string; name: string; title: string; mimeType: string }>;
    prompts: Array<{ name: string; title: string; description: string }>;
  };

  const openApi = JSON.parse(openApiRaw) as {
    openapi: string;
    paths: Record<string, Record<string, Record<string, unknown>>>;
    components: {
      schemas: {
        McpToolName: { enum: string[] };
        McpResourceTemplateUri: { enum: string[] };
        McpPromptName: { enum: string[] };
        McpToolAnnotations: {
          required: string[];
          properties: Record<string, { type: string; const?: boolean }>;
        };
        QimenIntent: { enum: string[]; default: string };
        BirthInputV2: {
          properties: {
            hourCertaintyMode: { enum: string[] };
          };
        };
        WestBirthRequest: {
          properties: Record<string, { type?: string; enum?: string[]; example?: string; default?: string }>;
        };
        HopBanRequest: {
          properties: {
            mode: { enum: string[] };
          };
        };
        TrachNhatRequest: {
          properties: {
            calendarMode: { enum: string[]; default: string };
            topN: { default: number };
          };
        };
      };
    };
  };

  it('enforces exact 17-tool, 2-resource-template, 6-prompt, protocol 2025-06-18, title & annotation parity across registry, live /api/mcp, .well-known/mcp.json, openapi.json, llms.txt, and skill.md', async () => {
    expect(MCP_PROTOCOL_VERSION).toBe('2025-06-18');
    expect(MCP_SUPPORTED_PROTOCOL_VERSIONS).toEqual(['2025-06-18']);
    expect(REMOTE_MCP_TOOLS).toHaveLength(17);
    expect(RESOURCE_TEMPLATES).toHaveLength(2);
    expect(MCP_PROMPTS).toHaveLength(6);

    // 1. Live GET /api/mcp and POST tools/list
    const getRes = await mcpHandler.fetch(new Request(MCP_ENDPOINT_URL, { method: 'GET' }));
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('MCP-Protocol-Version')).toBe('2025-06-18');
    const getJson = (await getRes.json()) as {
      protocolVersion: string;
      server: { name: string; version: string };
      tools: Array<{
        name: string;
        title: string;
        annotations: {
          readOnlyHint: boolean;
          destructiveHint: boolean;
          idempotentHint: boolean;
          openWorldHint: boolean;
        };
      }>;
    };
    expect(getJson.protocolVersion).toBe('2025-06-18');
    expect(getJson.server).toEqual(MCP_SERVER_INFO);

    const rpcListRes = await mcpHandler.fetch(
      new Request(MCP_ENDPOINT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      }),
    );
    expect(rpcListRes.status).toBe(200);
    const rpcList = (await rpcListRes.json()) as {
      result: {
        tools: Array<{
          name: string;
          title: string;
          annotations: {
            readOnlyHint: boolean;
            destructiveHint: boolean;
            idempotentHint: boolean;
            openWorldHint: boolean;
          };
          inputSchema: Record<string, unknown>;
          outputSchema: Record<string, unknown>;
        }>;
      };
    };

    const registryNames = REMOTE_MCP_TOOLS.map((t) => t.name);
    expect(getJson.tools.map((t) => t.name)).toEqual(registryNames);
    expect(rpcList.result.tools.map((t) => t.name)).toEqual(registryNames);
    expect(mcpJson.tools.map((t) => t.name)).toEqual(registryNames);
    expect(openApi.components.schemas.McpToolName.enum).toEqual(registryNames);

    for (let i = 0; i < REMOTE_MCP_TOOLS.length; i += 1) {
      const reg = REMOTE_MCP_TOOLS[i]!;
      const liveGet = getJson.tools[i]!;
      const liveRpc = rpcList.result.tools[i]!;
      const wellKnown = mcpJson.tools[i]!;

      expect(liveGet.title).toBe(reg.title);
      expect(liveRpc.title).toBe(reg.title);
      expect(wellKnown.title).toBe(reg.title);

      expect(reg.annotations).toEqual({
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      });
      expect(liveGet.annotations).toEqual(reg.annotations);
      expect(liveRpc.annotations).toEqual(reg.annotations);
      expect(wellKnown.annotations).toEqual(reg.annotations);
    }

    // OpenAPI McpToolAnnotations parity
    const annProps = openApi.components.schemas.McpToolAnnotations.properties;
    expect(annProps.readOnlyHint?.const).toBe(true);
    expect(annProps.destructiveHint?.const).toBe(false);
    expect(annProps.idempotentHint?.const).toBe(true);
    expect(annProps.openWorldHint?.const).toBe(false);

    // Resource templates & prompts exact order & naming
    expect(mcpJson.resourceTemplates.map((r) => r.uriTemplate)).toEqual(
      RESOURCE_TEMPLATES.map((r) => r.uriTemplate),
    );
    expect(mcpJson.resourceTemplates.map((r) => r.name)).toEqual(
      RESOURCE_TEMPLATES.map((r) => r.name),
    );
    expect(openApi.components.schemas.McpResourceTemplateUri.enum).toEqual(
      RESOURCE_TEMPLATES.map((r) => r.uriTemplate),
    );
    expect(mcpJson.prompts.map((p) => p.name)).toEqual(MCP_PROMPTS.map((p) => p.name));
    expect(mcpJson.prompts.map((p) => p.title)).toEqual(MCP_PROMPTS.map((p) => p.title));
    expect(openApi.components.schemas.McpPromptName.enum).toEqual(MCP_PROMPTS.map((p) => p.name));

    for (const doc of [llmsTxt, skillMd]) {
      for (const name of registryNames) expect(doc).toContain(name);
      for (const tpl of RESOURCE_TEMPLATES) expect(doc).toContain(tpl.uriTemplate);
      for (const p of MCP_PROMPTS) expect(doc).toContain(p.name);
      expect(doc).toContain('2025-06-18');
    }
  });

  it('verifies all 8 OpenAPI & discovery contract fixes (local tool count 16, kbRulesEvaluated 1863, hourCertaintyMode, West/Vedic schemas, Trach Nhat defaults & same-origin 403, 4-mode Hop Ban, HEAD /api/mcp)', async () => {
    // Fix #1: Local stdio sovana-mcp@0.7.0 tool count is 16 including compile_jyotish_chart & cast_qimen_chart
    expect(skillMd).toContain('Exposed Local Stdio Tools (16)');
    expect(skillMd).not.toContain('Exposed Local Stdio Tools (14)');
    expect(skillMd).toContain('compile_jyotish_chart');
    expect(skillMd).toContain('cast_qimen_chart');
    expect(llmsTxt).toContain('16 tools');

    // Fix #2: skill.md kbRulesEvaluated is 1863 (not 1683)
    expect(skillMd).toContain('"kbRulesEvaluated": 1863');
    expect(skillMd).not.toContain('"kbRulesEvaluated": 1683');

    // Fix #3: openapi.json BirthInputV2.hourCertaintyMode enum matches registry & normalizer (no SHICHEN_ONLY)
    const regBirthCertainty = (
      REMOTE_MCP_TOOLS[0]!.inputSchema.properties as Record<string, { enum?: string[] }>
    ).hourCertaintyMode?.enum;
    expect(regBirthCertainty).toEqual(['EXACT_TIME', 'TIME_WINDOW', 'UNKNOWN']);
    expect(openApi.components.schemas.BirthInputV2.properties.hourCertaintyMode.enum).toEqual([
      'EXACT_TIME',
      'TIME_WINDOW',
      'UNKNOWN',
    ]);
    expect(openApiRaw).not.toContain('SHICHEN_ONLY');

    // Fix #4: WestBirthRequest uses latitudeDeg/longitudeDeg & whole_sign; Vedic ayanamsa uses sidereal_lahiri
    const westProps = openApi.components.schemas.WestBirthRequest.properties;
    expect(westProps.latitudeDeg).toBeDefined();
    expect(westProps.longitudeDeg).toBeDefined();
    expect(westProps.lat).toBeUndefined();
    expect(westProps.lon).toBeUndefined();
    expect(westProps.houseSystem?.example).toBe('whole_sign');
    expect(westProps.houseSystem?.enum).toContain('whole_sign');
    expect(westProps.houseSystem?.enum).not.toContain('whole-sign');
    const regWestHouseEnum = (
      REMOTE_MCP_TOOLS.find((t) => t.name === 'cast_western_natal')!.inputSchema.properties as Record<
        string,
        { enum?: string[] }
      >
    ).houseSystem?.enum;
    expect(westProps.houseSystem?.enum).toEqual(regWestHouseEnum);

    const vedicReqBody = openApi.paths['/api/west/vedic']!.post!.requestBody as {
      content: {
        'application/json': {
          schema: { properties: { ayanamsa: { example?: string; enum?: string[]; default?: string } } };
        };
      };
    };
    const openApiVedicAyanamsa = vedicReqBody.content['application/json'].schema.properties.ayanamsa;
    const regVedicAyanamsa = (
      REMOTE_MCP_TOOLS.find((t) => t.name === 'cast_vedic_chart')!.inputSchema.properties as Record<
        string,
        { enum?: string[] }
      >
    ).ayanamsa?.enum;
    expect(openApiVedicAyanamsa.example).toBe('sidereal_lahiri');
    expect(openApiVedicAyanamsa.default).toBe('sidereal_lahiri');
    expect(openApiVedicAyanamsa.enum).toEqual(regVedicAyanamsa);

    // Fix #5: TrachNhatRequest calendarMode is VN_HISTORICAL/VN_UTC7/CN_UTC8 (default VN_HISTORICAL) & topN default 5
    const tnProps = openApi.components.schemas.TrachNhatRequest.properties;
    expect(tnProps.calendarMode.enum).toEqual(['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8']);
    expect(tnProps.calendarMode.default).toBe('VN_HISTORICAL');
    expect(tnProps.topN.default).toBe(5);

    // Fix #6: /api/trach-nhat same-origin 403 documented + external agents directed to find_auspicious_dates via /api/mcp
    const tnPost = openApi.paths['/api/trach-nhat']!.post! as {
      description: string;
      responses: Record<string, unknown>;
    };
    expect(tnPost.description).toMatch(/same-origin/i);
    expect(tnPost.description).toContain('403');
    expect(tnPost.description).toContain('find_auspicious_dates');
    expect(tnPost.responses['403']).toBeDefined();
    expect(llmsTxt).toMatch(/\/api\/trach-nhat.*same-origin.*403.*find_auspicious_dates/i);
    expect(skillMd).toMatch(/\/api\/trach-nhat.*same-origin.*403/i);
    expect(skillMd).toContain('find_auspicious_dates');

    // Fix #7: 4-mode Hop Ban alignment including BAN_BE_DONG_NGHIEP
    const hopBanModes = ['HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI', 'BAN_BE_DONG_NGHIEP'];
    const regHopBanModeEnum = (
      REMOTE_MCP_TOOLS.find((t) => t.name === 'analyze_hop_ban_synastry')!.inputSchema.properties as Record<
        string,
        { enum?: string[] }
      >
    ).mode?.enum;
    expect(regHopBanModeEnum).toEqual(hopBanModes);
    expect(openApi.components.schemas.HopBanRequest.properties.mode.enum).toEqual(hopBanModes);
    expect(mcpJsonRaw).toContain('BAN_BE_DONG_NGHIEP');
    expect(llmsTxt).toContain('BAN_BE_DONG_NGHIEP');
    expect(skillMd).toContain('BAN_BE_DONG_NGHIEP');

    const prompt4th = getPromptMessages('compare_relationship_hopban', {
      mode: 'BAN_BE_DONG_NGHIEP',
      activeSilo: 'nam-phai',
      targetYear: '2026',
    });
    expect(prompt4th.ok).toBe(true);

    const synRes = await executeMcpTool('analyze_hop_ban_synastry', {
      personA: SYNTHETIC_BIRTH_A,
      personB: SYNTHETIC_BIRTH_B,
      mode: 'BAN_BE_DONG_NGHIEP',
      targetYear: 2026,
    });
    expect(synRes.ok).toBe(true);
    if (synRes.ok) {
      expect(synRes.structuredContent.mode).toBe('BAN_BE_DONG_NGHIEP');
      expect(synRes.structuredContent.peerColleague).toBeDefined();
      expect(synRes.markdown).toContain('Bạn Bè – Đồng Nghiệp');
    }

    // Fix #8: HEAD /api/mcp documented in OpenAPI & returns 200 empty body live
    expect(openApi.paths['/api/mcp']!.head).toBeDefined();
    const headRes = await mcpHandler.fetch(new Request(MCP_ENDPOINT_URL, { method: 'HEAD' }));
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('MCP-Protocol-Version')).toBe('2025-06-18');
    expect(await headRes.text()).toBe('');
  });

  it('supports cast_qimen_chart across all 11 intents including tinh-cam, tim-do, and non-medical suc-khoe with bilingual schema descriptions', async () => {
    const qimenTool = REMOTE_MCP_TOOLS.find((t) => t.name === 'cast_qimen_chart')!;
    const intentProp = (
      qimenTool.inputSchema.properties as Record<string, { enum?: string[]; description?: string }>
    ).intent!;

    expect(intentProp.enum).toEqual([...ALL_MCP_QIMEN_INTENTS]);
    expect(openApi.components.schemas.QimenIntent.enum).toEqual([...ALL_MCP_QIMEN_INTENTS]);
    expect(qimenTool.description).toMatch(/Kỳ Môn Độn Giáp/);
    expect(qimenTool.description).toMatch(/tinh-cam.*tim-do.*suc-khoe/);
    expect(qimenTool.description).toMatch(/non-medical/i);
    expect(intentProp.description).toMatch(/Tình cảm.*love/i);
    expect(intentProp.description).toMatch(/Tìm đồ.*lost-item/i);
    expect(intentProp.description).toMatch(/phi y khoa.*non-medical/i);

    for (const intent of ['tinh-cam', 'tim-do', 'suc-khoe'] as const) {
      const res = await executeMcpTool('cast_qimen_chart', {
        date: '2026-06-21',
        time: '15:00',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent,
      });
      expect(res.ok, `intent=${intent}`).toBe(true);
      if (!res.ok) continue;

      const sc = res.structuredContent;
      expect(sc.intent).toBe(intent);
      expect(typeof sc.digest).toBe('string');
      const analysis = sc.qimenAnalysis as McpQimenClassicalAnalysis;
      expect(analysis.intent).toBe(intent);
      expect(analysis.bestDirections.length).toBeGreaterThanOrEqual(2);
      expect(analysis.avoidDirections.length).toBeGreaterThanOrEqual(2);

      const md = renderMcpToolMarkdown('cast_qimen_chart', sc);
      expect(md).toContain('Best Directions');

      if (intent === 'suc-khoe') {
        expect(analysis.nonMedicalDisclaimerVi).toBe(NON_MEDICAL_QIMEN_DISCLAIMER_VI);
        expect(analysis.directionalAdviceVi).toMatch(/phi y khoa|không chẩn đoán/i);
        expect(md).toContain(NON_MEDICAL_QIMEN_DISCLAIMER_VI);
        // Must never contain clinical diagnosis or prescription language
        expect(analysis.directionalAdviceVi).not.toMatch(/ung thư|tiểu đường|kê đơn thuốc|chẩn đoán bệnh/i);
      } else {
        expect(analysis.nonMedicalDisclaimerVi).toBeUndefined();
      }
    }

    const badIntent = await executeMcpTool('cast_qimen_chart', {
      date: '2026-06-21',
      time: '15:00',
      location: 'Hà Nội',
      intent: 'invalid-qimen-intent',
    });
    expect(badIntent.ok).toBe(false);
    if (!badIntent.ok) {
      expect(badIntent.message).toContain('tinh-cam');
      expect(badIntent.message).toContain('tim-do');
      expect(badIntent.message).toContain('suc-khoe');
    }
  });

  it('clearly separates Hosted Remote MCP vs Local Open-Source Kernel (sovana-lab/sovana) and includes Goose, Zed, Cline, and Roo Code quick-start snippets', () => {
    for (const [label, doc] of [
      ['llms.txt', llmsTxt],
      ['skill.md', skillMd],
    ] as const) {
      const remoteIdx = doc.indexOf('https://vanmenh-tuvi.vercel.app/api/mcp');
      const localIdx = doc.indexOf('npx -y sovana-mcp');
      expect(remoteIdx, `${label} must include Remote MCP URL`).toBeGreaterThan(-1);
      expect(localIdx, `${label} must include Local Stdio CLI`).toBeGreaterThan(-1);
      expect(remoteIdx, `${label} must place Remote MCP ahead of Local Stdio`).toBeLessThan(localIdx);
      expect(doc, `${label} must link sovana-lab/sovana repo`).toContain('https://github.com/sovana-lab/sovana');
      for (const client of ['Goose', 'Zed', 'Cline', 'Roo Code']) {
        expect(doc, `${label} must mention ${client}`).toContain(client);
      }
    }

    // skill.md quick-start config blocks for Goose, Zed, Cline, Roo Code
    expect(skillMd).toContain('~/.config/goose/config.yaml');
    expect(skillMd).toContain('type: streamable_http');
    expect(skillMd).toContain('~/.config/zed/settings.json');
    expect(skillMd).toContain('"context_servers"');
    expect(skillMd).toContain('cline_mcp_settings.json');
    expect(skillMd).toContain('.roo/mcp.json');
    expect(skillMd).toContain('"type": "streamableHttp"');

    // .well-known/mcp.json separates hosted vs local repo cleanly
    const localServer = mcpJson.servers.find((s) => s.id === 'sovana-local-stdio');
    expect(localServer?.repository).toBe('https://github.com/sovana-lab/sovana');
  });

  it('guarantees zero forbidden public-JSON identifiers, zero dead OpenAPI routes, zero real birth PII, and strictly 12 non-_lib Vercel API routes', () => {
    for (const forbidden of FORBIDDEN_PUBLIC_JSON_SUBSTRINGS) {
      expect(mcpJsonRaw.includes(forbidden), `.well-known/mcp.json leaked ${forbidden}`).toBe(false);
      expect(openApiRaw.includes(forbidden), `openapi.json leaked ${forbidden}`).toBe(false);
    }

    // Strictly 12 non-_lib .ts routes under api/ (Vercel Hobby hard cap)
    const routes = collectNonLibApiRoutes(API_DIR);
    expect(routes).toHaveLength(12);

    // Every OpenAPI /api/* path must map to a real route or vercel.json rewrite
    const rewriteSources = new Set(vercelJson.rewrites.map((r) => r.source));
    for (const apiPath of Object.keys(openApi.paths)) {
      if (rewriteSources.has(apiPath)) continue;
      const rel = apiPath.replace(/^\//, '');
      const exactTs = path.join(REPO_ROOT, `${rel}.ts`);
      const westDynamic =
        apiPath.startsWith('/api/west/') &&
        fs.existsSync(path.join(REPO_ROOT, 'api', 'west', '[action].ts'));
      expect(
        fs.existsSync(exactTs) || westDynamic,
        `Dead OpenAPI route: ${apiPath}`,
      ).toBe(true);
    }

    // Zero private PII strings in discovery files
    const piiNeedlePatterns = [
      /2006-08-31/,
      /01:45.*Thái Bình/i,
      /Bệnh viện Phụ sản/i,
    ];
    for (const [label, text] of [
      ['.well-known/mcp.json', mcpJsonRaw],
      ['openapi.json', openApiRaw],
      ['llms.txt', llmsTxt],
      ['skill.md', skillMd],
    ] as const) {
      for (const re of piiNeedlePatterns) {
        expect(re.test(text), `${label} must not contain private birth PII`).toBe(false);
      }
    }
  });
});
