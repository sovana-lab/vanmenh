import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSovanaWasmEngine } from 'sovana-geo-time';
import chartBundleRoute from '../../api/chart/bundle.js';
import expertAskRoute from '../../api/expert/[action].js';
import healthRoute from '../../api/health.js';
import westRoute from '../../api/west/[action].js';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import {
  MAX_ENHANCE_TOKEN_LENGTH,
  computeChartSha256,
  computePacketHash,
  signEnhanceToken,
  verifyEnhanceToken,
} from '../../api/_lib/enhanceToken.js';
import { STAR_PLAIN_PROFILE } from '../../api/_lib/expertSynthesis.js';
import type { ExpertQaAnswer, ExpertReportViewModel } from '../../api/_lib/expertTypes.js';
import {
  BIRTH_PII_CHART_CONTEXT_KEYS,
  stripBirthPiiFromChartContext,
} from '../../api/_lib/feedback.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { effectivePalaceEvidence } from '../../api/_lib/palaceEvidence.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { buildPlainTextDossier } from '../../apps/web/src/lib/textDossier.js';
import type { BirthProfileState } from '../../apps/web/src/lib/urlState.js';
import type { WebFullBundle } from '../../apps/web/src/types/viewModels.js';

const FORBIDDEN_ORGAN_DISEASE_RE =
  /(?<![\p{L}\p{N}])(?:tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đường huyết|dạ dày|gan thận|gan mật|phòng bệnh sớm|thận thủy|ung thư|đột quỵ|tai biến|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể)(?![\p{L}\p{N}])/iu;

const FORBIDDEN_MEDICAL_RE = new RegExp(
  `${FORBIDDEN_ORGAN_DISEASE_RE.source}|(?<![\\p{L}\\p{N}])(?:chẩn đoán|điều trị)(?![\\p{L}\\p{N}])`,
  'iu',
);

const FORBIDDEN_II11_SECTION_RE = /\b11\.[12](?:\.\d+)?\b/;
const FORBIDDEN_II11_RUNTIME_RE = /(?:II\.11(?![0-9])|\b11\.[12](?:\.\d+)?\b)/i;
const ZIWEI_SILOS = new Set(['nam-phai', 'toan-thu', 'bac-phai-phi-tinh']);

const NEGATED_CLINICAL_DISCLAIMER_RE =
  /(?:không\s+(?:thay thế|xác định|dùng|phải|thể\s+thay\s+thế)|tránh\s+suy\s+diễn)[^."]{0,80}$/i;

function collectPatternLeak(leaks: string[], label: string, text: string, re: RegExp): void {
  const m = re.exec(text);
  if (m) {
    const start = Math.max(0, m.index - 80);
    const end = Math.min(text.length, m.index + m[0].length + 120);
    leaks.push(`${label} matched "${m[0]}" at offset ${m.index}: ...${text.slice(start, end)}...`);
  }
}

function collectMedicalClaimLeak(leaks: string[], label: string, text: string): void {
  collectPatternLeak(leaks, label, text, FORBIDDEN_ORGAN_DISEASE_RE);
  const diagRe = /chẩn đoán|điều trị/gi;
  let m: RegExpExecArray | null;
  while ((m = diagRe.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 90), m.index);
    if (!NEGATED_CLINICAL_DISCLAIMER_RE.test(before)) {
      const start = Math.max(0, m.index - 80);
      const end = Math.min(text.length, m.index + m[0].length + 120);
      leaks.push(
        `${label} emitted non-disclaimer "${m[0]}" at offset ${m.index}: ...${text.slice(start, end)}...`,
      );
      break;
    }
  }
}

const SCHOOLS = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const;

const TEST_CHARTS = [
  {
    label: '2004-male-dan',
    birthInput: {
      name: 'Lê Quang Minh',
      gender: 'male' as const,
      year: 2004,
      month: 4,
      day: 18,
      hour: 3,
      minute: 30,
      calendarMode: 'VN_HISTORICAL' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      birthLocation: 'Hải Phòng',
      currentLocation: 'Hà Nội',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME' as const,
      twinPosition: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    },
    mcp: { date: '2004-04-18', time: '03:30', gender: 'male', location: 'Hải Phòng' },
  },
  {
    label: '1992-female-ngo',
    birthInput: {
      name: 'Trần Minh Anh',
      gender: 'female' as const,
      year: 1992,
      month: 11,
      day: 20,
      hour: 12,
      minute: 15,
      calendarMode: 'VN_HISTORICAL' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      birthLocation: 'TP. Hồ Chí Minh',
      currentLocation: 'TP. Hồ Chí Minh',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME' as const,
      twinPosition: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    },
    mcp: { date: '1992-11-20', time: '12:15', gender: 'female', location: 'TP. Hồ Chí Minh' },
  },
  {
    label: '1988-male-tuat',
    birthInput: {
      name: 'Lê Hoàng Nam',
      gender: 'male' as const,
      year: 1988,
      month: 4,
      day: 12,
      hour: 20,
      minute: 30,
      calendarMode: 'VN_HISTORICAL' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      birthLocation: 'Hà Nội',
      currentLocation: 'Đà Nẵng',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME' as const,
      twinPosition: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    },
    mcp: { date: '1988-04-12', time: '20:30', gender: 'male', location: 'Hà Nội' },
  },
] as const;

describe('Gen-6 Security Hardening Regression Suite (H1, M2, L1)', () => {
  const originalFetch = globalThis.fetch;
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    'ENHANCE_TOKEN_SECRET',
    'RECT_TOKEN_SECRET',
    'VERCEL',
    'NODE_ENV',
    'GITHUB_FEEDBACK_TOKEN',
    'GITHUB_FEEDBACK_REPO',
  ];

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    for (const k of envKeys) {
      savedEnv[k] = process.env[k];
    }
    resetRateLimitStore();
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = savedEnv[k];
      }
    }
    resetRateLimitStore();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('Fix H1 + Gen-8 P1-1: Purge II.11.* citations & organ/disease Ziwei tat_ach claims', () => {
    it('neutralizes all 44 non-CT/ST Ziwei tat_ach rules & 5+ non-tat_ach clinical rules while preserving VM-CT-* and VM-CC-050 catalog sources', () => {
      const rules = getKbRules();
      expect(rules.length).toBeGreaterThan(1500);

      // 1. VM-CT-* and VM-CC-050 preserve catalog classicalSource for KB provenance tests
      //    while VM-CT-* claims stay neutral placement descriptions (zero clinical/organ claims).
      for (const id of ['VM-CT-108', 'VM-CT-268', 'VM-CT-304']) {
        const rule = rules.find((r) => r.id === id);
        expect(rule, `Expected KB rule ${id}`).toBeDefined();
        expect(rule!.classicalSource).toContain('Tân Biên');
        expect(rule!.claimVi).toContain('ở Tật Ách thuộc nhóm');
        expect(rule!.claimVi).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(rule!.actionableAdviceVi ?? '').not.toMatch(FORBIDDEN_MEDICAL_RE);
      }
      for (const id of ['VM-CT-347', 'VM-CT-348']) {
        const rule = rules.find((r) => r.id === id);
        expect(rule, `Expected KB rule ${id}`).toBeDefined();
        expect(rule!.classicalSource).toContain('Toàn Thư mục Tật Ách');
        expect(rule!.claimVi).not.toMatch(FORBIDDEN_MEDICAL_RE);
      }
      const cc050 = rules.find((r) => r.id === 'VM-CC-050');
      expect(cc050, 'Expected KB rule VM-CC-050').toBeDefined();
      expect(cc050!.polarity).toBe('TRUNG');
      expect(cc050!.classicalSource).toContain('11.2.18 và 11.2.26');
      expect(cc050!.claimVi).toContain('Lá số không cho biết');
      expect(cc050!.actionableAdviceVi ?? '').not.toMatch(/phẫu thuật|tiểu phẫu/i);

      // 2. All 44 non-VM-(CT|ST)- Ziwei tat_ach rules (outside VM-CC-045/050 catalog qualifications)
      //    emit ZERO clinical/organ terms and ZERO 11.1.*/11.2.* section citations.
      const nonCtStZiweiTatAch = rules.filter(
        (r) =>
          ZIWEI_SILOS.has(r.silo) &&
          r.domain === 'tat_ach' &&
          !/^VM-(CT|ST)-/.test(r.id) &&
          r.id !== 'VM-CC-045' &&
          r.id !== 'VM-CC-050',
      );
      expect(nonCtStZiweiTatAch.length).toBeGreaterThanOrEqual(44);
      for (const rule of nonCtStZiweiTatAch) {
        expect(rule.polarity, `${rule.id} polarity`).toBe('TRUNG');
        expect(rule.classicalStatus, `${rule.id} classicalStatus`).toBe('editorial_synthesis');
        expect(
          rule.claimVi,
          `Non-CT/ST tat_ach rule ${rule.id} leaked medical claim: ${rule.claimVi}`,
        ).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(
          rule.actionableAdviceVi ?? '',
          `Non-CT/ST tat_ach rule ${rule.id} leaked medical advice: ${rule.actionableAdviceVi}`,
        ).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(
          rule.classicalSource,
          `Non-CT/ST tat_ach rule ${rule.id} leaked 11.1/11.2 citation: ${rule.classicalSource}`,
        ).not.toMatch(FORBIDDEN_II11_SECTION_RE);
        expect(rule.hanziOriginal, `${rule.id} hanziOriginal`).toBeUndefined();
      }

      // 3. The 5 targeted non-tat_ach clinical rules (plus all other non-CT/ST Ziwei non-CC-050 rules)
      //    must emit ZERO clinical/organ terms in claimVi or actionableAdviceVi.
      for (const id of ['VM-TT-086', 'VM-TT-203', 'VM-TH40-004', 'VM-ZZ60-025', 'VM-ZZ60-033']) {
        const rule = rules.find((r) => r.id === id);
        expect(rule, `Expected non-tat_ach clinical rule ${id}`).toBeDefined();
        expect(rule!.polarity, `${id} polarity`).toBe('TRUNG');
        expect(rule!.classicalStatus, `${id} classicalStatus`).toBe('editorial_synthesis');
        expect(rule!.claimVi, `${id} claimVi`).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(rule!.actionableAdviceVi ?? '', `${id} actionableAdviceVi`).not.toMatch(
          FORBIDDEN_MEDICAL_RE,
        );
      }

      for (const rule of rules) {
        if (!ZIWEI_SILOS.has(rule.silo) || /^VM-(CT|ST)-/.test(rule.id) || rule.id === 'VM-CC-050') {
          continue;
        }
        expect(
          rule.claimVi,
          `Ziwei rule ${rule.id} leaked clinical/organ claim: ${rule.claimVi}`,
        ).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(
          rule.actionableAdviceVi ?? '',
          `Ziwei rule ${rule.id} leaked clinical/organ advice: ${rule.actionableAdviceVi}`,
        ).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(
          rule.classicalSource,
          `Non-CT/ST Ziwei rule ${rule.id} leaked 11.1/11.2 citation: ${rule.classicalSource}`,
        ).not.toMatch(FORBIDDEN_II11_SECTION_RE);
      }

      // 4. Defensive pass-through check on effectivePalaceEvidence with synthetic clinical tat_ach rule
      const syntheticTatAch = effectivePalaceEvidence({
        id: 'VM-TT-SYNTHETIC',
        silo: 'nam-phai',
        domain: 'tat_ach',
        polarity: 'HUNG',
        weight: 1,
        when: { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Tật Ách' },
        claimVi: 'Cung Tật Ách có Liêm Trinh dễ mắc bệnh tim mạch, huyết áp và cần phẫu thuật.',
        actionableAdviceVi: 'Nên đi khám sức khỏe định kỳ và tầm soát tim mạch.',
        classicalSource: 'Tân Biên II · mục 11.2.1',
        classicalStatus: 'verified',
      } as Parameters<typeof effectivePalaceEvidence>[0]);
      expect(syntheticTatAch.polarity).toBe('TRUNG');
      expect(syntheticTatAch.classicalStatus).toBe('editorial_synthesis');
      expect(syntheticTatAch.claimVi).not.toMatch(FORBIDDEN_MEDICAL_RE);
      expect(syntheticTatAch.actionableAdviceVi ?? '').not.toMatch(FORBIDDEN_MEDICAL_RE);
      expect(syntheticTatAch.classicalSource).not.toMatch(FORBIDDEN_II11_SECTION_RE);
      expect(syntheticTatAch.classicalSource).toContain('tham chiếu văn hóa');

      // 5. STAR_PLAIN_PROFILE health notes must never carry organ/disease claims
      for (const [star, profile] of Object.entries(STAR_PLAIN_PROFILE)) {
        expect(profile.healthNote, `STAR_PLAIN_PROFILE[${star}].healthNote`).not.toMatch(
          FORBIDDEN_MEDICAL_RE,
        );
      }
    });

    it('all runtime API responses (/api/chart/bundle with includeXray false & true, /api/expert/*, ReadingDocumentV2, /api/mcp, textDossier) emit ZERO medical/organ strings & ZERO II.11/11.1/11.2 citations across all 3 schools', async () => {
      const leaks: string[] = [];
      for (const school of SCHOOLS) {
        for (const fixture of TEST_CHARTS) {
          resetRateLimitStore();

          // 1. Expert Q&A (suc-khoe)
          const qaRes = await expertAskRoute.fetch(
            new Request('http://localhost/api/expert/ask', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                birthInput: { ...fixture.birthInput, activeSilo: school },
                topicId: 'suc-khoe',
                questionText: 'Nhịp sinh hoạt và sức khỏe của tôi năm nay cần lưu tâm điều gì?',
              }),
            }),
          );
          expect(qaRes.status, `expertQa ${school}/${fixture.label}`).toBe(200);
          const qaJson = (await qaRes.json()) as { ok: boolean; answer: ExpertQaAnswer };
          expect(qaJson.ok).toBe(true);
          const { specialNoticeVi: _notice, disclaimerVi: _disclaimer, ...qaCore } = qaJson.answer;
          const qaCoreSerialized = JSON.stringify(qaCore);
          const qaSerialized = JSON.stringify(qaJson.answer);
          collectMedicalClaimLeak(leaks, `expertQa [${school}/${fixture.label}]`, qaCoreSerialized);
          collectPatternLeak(
            leaks,
            `expertQa organ [${school}/${fixture.label}]`,
            qaSerialized,
            FORBIDDEN_ORGAN_DISEASE_RE,
          );
          collectPatternLeak(
            leaks,
            `expertQa II.11 [${school}/${fixture.label}]`,
            qaSerialized,
            FORBIDDEN_II11_RUNTIME_RE,
          );

          // 2. /api/expert/reading-agent (ReadingDocumentV2)
          const readingRes = await expertAskRoute.fetch(
            new Request('http://localhost/api/expert/reading-agent', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                birthInput: { ...fixture.birthInput, activeSilo: school },
                topic: 'ban-than',
              }),
            }),
          );
          expect(readingRes.status, `reading-agent ${school}/${fixture.label}`).toBe(200);
          const readingSerialized = await readingRes.text();
          collectMedicalClaimLeak(
            leaks,
            `ReadingDocumentV2 [${school}/${fixture.label}]`,
            readingSerialized,
          );
          collectPatternLeak(
            leaks,
            `ReadingDocumentV2 II.11 [${school}/${fixture.label}]`,
            readingSerialized,
            FORBIDDEN_II11_RUNTIME_RE,
          );

          // 3. POST /api/chart/bundle with BOTH includeXray: false and includeXray: true
          let xrayBundle: WebFullBundle | null = null;
          for (const includeXray of [false, true] as const) {
            resetRateLimitStore();
            const bundleRes = await chartBundleRoute.fetch(
              new Request('http://localhost/api/chart/bundle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  birthInput: { ...fixture.birthInput, activeSilo: school },
                  includeXray,
                }),
              }),
            );
            expect(bundleRes.status, `bundle(xray=${includeXray}) ${school}/${fixture.label}`).toBe(
              200,
            );
            const bundleJson = (await bundleRes.json()) as WebFullBundle & {
              expertReport?: ExpertReportViewModel;
            };
            expect(bundleJson.expertReport).toBeDefined();

            const allChips = bundleJson.allProvenanceChips ?? [];
            const ziweiTatAchChips = allChips.filter(
              (c) => c.domain === 'tat_ach' && c.silo !== 'bazi',
            );
            expect(
              ziweiTatAchChips,
              `bundle(xray=${includeXray}) leaked Ziwei tat_ach chips [${school}/${fixture.label}]`,
            ).toHaveLength(0);

            const chipsAndConflictsSerialized = JSON.stringify({
              allProvenanceChips: allChips,
              conflicts: bundleJson.conflicts,
            });
            collectPatternLeak(
              leaks,
              `bundle chips/conflicts medical (xray=${includeXray}) [${school}/${fixture.label}]`,
              chipsAndConflictsSerialized,
              FORBIDDEN_MEDICAL_RE,
            );
            collectPatternLeak(
              leaks,
              `bundle chips/conflicts II.11 (xray=${includeXray}) [${school}/${fixture.label}]`,
              chipsAndConflictsSerialized,
              FORBIDDEN_II11_RUNTIME_RE,
            );

            const checkedSections = {
              domainSections: bundleJson.domainSections,
              allProvenanceChips: allChips,
              conflicts: bundleJson.conflicts,
              expertReport: bundleJson.expertReport,
            };
            const fullBundleSerialized = JSON.stringify(bundleJson);
            const sectionsSerialized = JSON.stringify(checkedSections);

            collectMedicalClaimLeak(
              leaks,
              `bundle sections (xray=${includeXray}) [${school}/${fixture.label}]`,
              sectionsSerialized,
            );
            collectPatternLeak(
              leaks,
              `bundle sections II.11 (xray=${includeXray}) [${school}/${fixture.label}]`,
              sectionsSerialized,
              FORBIDDEN_II11_RUNTIME_RE,
            );
            collectMedicalClaimLeak(
              leaks,
              `full bundle (xray=${includeXray}) [${school}/${fixture.label}]`,
              fullBundleSerialized,
            );
            collectPatternLeak(
              leaks,
              `full bundle II.11 (xray=${includeXray}) [${school}/${fixture.label}]`,
              fullBundleSerialized,
              FORBIDDEN_II11_RUNTIME_RE,
            );

            if (includeXray) {
              xrayBundle = bundleJson;
            }
          }

          // 4. Plain-text dossier export (textDossier) from live bundle
          expect(xrayBundle).not.toBeNull();
          const profileForDossier: BirthProfileState = {
            fullName: fixture.birthInput.name,
            gender: fixture.birthInput.gender,
            date: `${fixture.birthInput.year}-${String(fixture.birthInput.month).padStart(2, '0')}-${String(fixture.birthInput.day).padStart(2, '0')}`,
            time: `${String(fixture.birthInput.hour).padStart(2, '0')}:${String(fixture.birthInput.minute).padStart(2, '0')}`,
            hourCertaintyMode: 'EXACT_TIME',
            hourOrigin: 'entered',
            lockedShichenBranch: null,
            birthLocation: fixture.birthInput.birthLocation,
            currentLocation: fixture.birthInput.currentLocation,
            calendarMode: fixture.birthInput.calendarMode,
            leapMonthPolicy: fixture.birthInput.leapMonthPolicy,
            lateZiPolicy: fixture.birthInput.lateZiPolicy,
            timeMode: 'civil',
            activeSilo: school,
            targetYear: fixture.birthInput.targetYear,
            twinPosition: fixture.birthInput.twinPosition,
            hospitalVerifiedHour: true,
          };
          const dossierText = buildPlainTextDossier(profileForDossier, xrayBundle!, null);
          collectMedicalClaimLeak(leaks, `textDossier [${school}/${fixture.label}]`, dossierText);
          collectPatternLeak(
            leaks,
            `textDossier II.11 [${school}/${fixture.label}]`,
            dossierText,
            FORBIDDEN_II11_RUNTIME_RE,
          );

          // 5. MCP tools: ask_ziwei_master, cast_ziwei_bazi_chart, get_grounded_reading
          const mcpCalls: Array<{ tool: string; args: Record<string, unknown> }> = [
            {
              tool: 'ask_ziwei_master',
              args: {
                ...fixture.mcp,
                activeSilo: school,
                targetYear: 2026,
                topic: 'health',
                question: 'Tình trạng sức khỏe và nhịp nghỉ ngơi năm nay cần chú ý gì?',
              },
            },
            {
              tool: 'cast_ziwei_bazi_chart',
              args: {
                ...fixture.mcp,
                activeSilo: school,
                targetYear: 2026,
              },
            },
            {
              tool: 'get_grounded_reading',
              args: {
                ...fixture.mcp,
                activeSilo: school,
                targetYear: 2026,
                topics: ['ban-than'],
              },
            },
          ];

          for (const call of mcpCalls) {
            const mcpRes = await executeMcpTool(call.tool, call.args);
            expect(mcpRes.ok, `MCP ${call.tool} ${school}/${fixture.label}`).toBe(true);
            if (mcpRes.ok) {
              const mcpCombined = `${mcpRes.markdown}\n${JSON.stringify(mcpRes.structuredContent)}`;
              collectMedicalClaimLeak(
                leaks,
                `MCP ${call.tool} [${school}/${fixture.label}]`,
                mcpCombined,
              );
              collectPatternLeak(
                leaks,
                `MCP ${call.tool} II.11 [${school}/${fixture.label}]`,
                mcpCombined,
                FORBIDDEN_II11_RUNTIME_RE,
              );
            }
          }
        }
      }
      expect(leaks, leaks.join('\n')).toEqual([]);
    }, 60_000);
  });

  describe('Fix M2: Feedback Birth/Shichen PII Stripping & /api/health POST Gating', () => {
    it('stripBirthPiiFromChartContext strips trueSolarTime & shichen keys while retaining non-PII knobs', () => {
      for (const requiredKey of [
        'birthDate',
        'birthTime',
        'birthLocation',
        'trueSolarTime',
        'civilShichenVi',
        'trueSolarShichenVi',
        'effectiveShichenBranch',
      ]) {
        expect(BIRTH_PII_CHART_CONTEXT_KEYS.has(requiredKey)).toBe(true);
      }

      const stripped = stripBirthPiiFromChartContext({
        birthDate: '1995-11-03',
        birthTime: '08:50',
        birthLocation: 'TP. Hồ Chí Minh',
        trueSolarTime: '09:13',
        civilShichenVi: 'Thìn',
        trueSolarShichenVi: 'Tỵ',
        effectiveShichenBranch: 4,
        true_solar_time: '09:13',
        CIVIL_SHICHEN_VI: 'Thìn',
        timeMode: 'civil',
        activeSilo: 'nam-phai',
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        chartSha256: 'abc123def456',
      });

      expect(stripped).toEqual({
        timeMode: 'civil',
        activeSilo: 'nam-phai',
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        chartSha256: 'abc123def456',
      });

      expect(stripBirthPiiFromChartContext(null)).toBeNull();
      expect(
        stripBirthPiiFromChartContext({
          trueSolarTime: '09:13',
          civilShichenVi: 'Thìn',
          trueSolarShichenVi: 'Tỵ',
          effectiveShichenBranch: 4,
        }),
      ).toBeNull();
    });

    it('gates POST /api/health strictly to action=feedback or /api/feedback and rejects bare POST /api/health with 405', async () => {
      // Bare POST /api/health -> 405 Method Not Allowed
      const barePost = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.90',
          },
          body: JSON.stringify({ rating: 5, message: 'Should be rejected on bare /api/health' }),
        }),
      );
      expect(barePost.status).toBe(405);
      expect(barePost.headers.get('allow')).toContain('GET');

      // Wrong action query param -> 405
      const wrongActionPost = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health?action=other', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.91',
          },
          body: JSON.stringify({ rating: 5, message: 'Wrong action' }),
        }),
      );
      expect(wrongActionPost.status).toBe(405);

      // GET /api/health still returns 200
      const getHealth = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health', {
          method: 'GET',
          headers: { 'X-Forwarded-For': '203.0.113.92' },
        }),
      );
      expect(getHealth.status).toBe(200);
      const healthBody = (await getHealth.json()) as { ok: boolean };
      expect(healthBody.ok).toBe(true);
    });

    it('accepts POST /api/health?action=feedback and POST /api/feedback while stripping trueSolarTime & shichen PII from stdout logs and GitHub payload', async () => {
      const infoLogs: string[] = [];
      vi.spyOn(console, 'info').mockImplementation((...args: unknown[]) => {
        infoLogs.push(args.map(String).join(' '));
      });

      const payload = {
        rating: 5,
        category: 'chart_mismatch',
        message: 'Kiểm tra ẩn thông tin giờ sinh mặt trời.',
        includeChartContext: true,
        chartContext: {
          birthDate: '1995-11-03',
          birthTime: '08:50',
          birthLocation: 'TP. Hồ Chí Minh',
          trueSolarTime: '09:13',
          civilShichenVi: 'Giờ Thìn (07-09)',
          trueSolarShichenVi: 'Giờ Tỵ (09-11)',
          effectiveShichenBranch: 4,
          timeMode: 'civil',
          activeSilo: 'nam-phai',
          calendarMode: 'VN_HISTORICAL',
          leapMonthPolicy: 'keep',
          chartSha256: 'sha256-safe-knobs',
        },
      };

      // 1. Direct /api/health?action=feedback (Vercel rewrite path, no GitHub token -> stdout log)
      delete process.env.GITHUB_FEEDBACK_TOKEN;
      const rewriteRes = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health?action=feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.93',
          },
          body: JSON.stringify(payload),
        }),
      );
      expect([200, 202]).toContain(rewriteRes.status);
      const rewriteJson = (await rewriteRes.json()) as { ok: boolean; referenceId?: string };
      expect(rewriteJson.ok).toBe(true);
      expect(rewriteJson.referenceId).toMatch(/^fb-/);

      const combinedLogs = infoLogs.join('\n');
      for (const secretMarker of [
        'trueSolarTime',
        '09:13',
        'civilShichenVi',
        'trueSolarShichenVi',
        'effectiveShichenBranch',
        '1995-11-03',
        '08:50',
        'TP. Hồ Chí Minh',
      ]) {
        expect(combinedLogs, `stdout leaked ${secretMarker}`).not.toContain(secretMarker);
      }
      expect(combinedLogs).toContain('sha256-safe-knobs');
      expect(combinedLogs).toContain('nam-phai');

      // 2. Direct /api/feedback with mocked GitHub delivery -> verify GitHub body also strips PII
      process.env.GITHUB_FEEDBACK_TOKEN = 'ghp_test_token_only';
      let capturedGitHubBody = '';
      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
          capturedGitHubBody = String(init?.body ?? '');
          return new Response(JSON.stringify({ number: 999, html_url: 'https://github.com/example/999' }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          });
        }),
      );

      const directRes = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.94',
          },
          body: JSON.stringify(payload),
        }),
      );
      expect(directRes.status).toBe(200);
      expect(capturedGitHubBody).toContain('sha256-safe-knobs');
      expect(capturedGitHubBody).toContain('nam-phai');
      for (const secretMarker of [
        'trueSolarTime',
        '09:13',
        'civilShichenVi',
        'trueSolarShichenVi',
        'effectiveShichenBranch',
        '1995-11-03',
        '08:50',
        'TP. Hồ Chí Minh',
      ]) {
        expect(capturedGitHubBody, `GitHub issue body leaked ${secretMarker}`).not.toContain(
          secretMarker,
        );
      }
    });
  });

  describe('Fix L1: verifyEnhanceToken <= 8192 cap & mcp/handlers.ts catch block sanitization', () => {
    it('rejects oversized (> 8192 char) enhance tokens cleanly without decoding or throwing while accepting valid tokens', () => {
      expect(MAX_ENHANCE_TOKEN_LENGTH).toBe(8192);
      const secret = 'gen6-test-enhance-secret-32-bytes!!';
      process.env.ENHANCE_TOKEN_SECRET = secret;
      const nowSec = 1_750_000_000;

      // Oversized tokens (8193 chars and 64 KB) rejected immediately with token_too_large
      expect(verifyEnhanceToken('a'.repeat(MAX_ENHANCE_TOKEN_LENGTH + 1), { secret, nowSec })).toEqual({
        ok: false,
        code: 'token_too_large',
      });
      expect(
        verifyEnhanceToken(`${'A'.repeat(65_536)}.${'B'.repeat(43)}`, { secret, nowSec }),
      ).toEqual({
        ok: false,
        code: 'token_too_large',
      });

      // Even without a configured secret, oversized tokens fail fast before secret lookup
      delete process.env.ENHANCE_TOKEN_SECRET;
      expect(verifyEnhanceToken('x'.repeat(MAX_ENHANCE_TOKEN_LENGTH + 1), { nowSec })).toEqual({
        ok: false,
        code: 'token_too_large',
      });

      // Non-string input fails cleanly without throwing
      expect(verifyEnhanceToken(null as unknown as string, { secret, nowSec })).toEqual({
        ok: false,
        code: 'malformed',
      });

      // Valid token <= 8192 chars still verifies cleanly
      const chartSha256 = computeChartSha256({ k: 'gen6-valid-chart' });
      const packetHash = computePacketHash({ topic: 'nghe', ok: true });
      const validToken = signEnhanceToken(
        { chartSha256, topicHashes: { nghe: packetHash } },
        { secret, nowSec },
      );
      expect(validToken.length).toBeLessThanOrEqual(MAX_ENHANCE_TOKEN_LENGTH);
      const verified = verifyEnhanceToken(validToken, {
        secret,
        nowSec: nowSec + 5,
        expectedTopic: 'nghe',
        expectedPacketHash: packetHash,
      });
      expect(verified.ok).toBe(true);
    });

    it('sanitizes unexpected internal/env errors (e.g., RECT_TOKEN_SECRET) in mcp/handlers.ts catch block while preserving safe validation errors', async () => {
      const errorLogs: string[] = [];
      vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
        errorLogs.push(args.map(String).join(' '));
      });

      // Trigger real production RECT_TOKEN_SECRET throw inside rectify_birth_hour
      process.env.VERCEL = '1';
      delete process.env.RECT_TOKEN_SECRET;
      delete process.env.ENHANCE_TOKEN_SECRET;

      const internalErrRes = await executeMcpTool('rectify_birth_hour', {
        date: '1995-06-15',
        gender: 'male',
        location: 'Hà Nội',
        action: 'init',
      });
      expect(internalErrRes.ok).toBe(false);
      if (!internalErrRes.ok) {
        expect(internalErrRes.message).toBe('Internal deterministic engine error.');
        expect(internalErrRes.message).not.toContain('RECT_TOKEN_SECRET');
        expect(internalErrRes.message).not.toContain('ENHANCE_TOKEN_SECRET');
        expect(internalErrRes.message).not.toMatch(/\bat\s+\S+\s*\(/);
      }
      // Server-side console.error recorded the diagnostic
      expect(errorLogs.join('\n')).toContain('[VANMENH_MCP_INTERNAL_ERROR]');

      // Safe user-input validation error is still returned cleanly to callers
      const validationRes = await executeMcpTool('cast_western_natal', {
        date: '1995-06-15',
        location: 'Hà Nội',
      });
      expect(validationRes.ok).toBe(false);
      if (!validationRes.ok) {
        expect(validationRes.message).toContain('explicit birth time');
        expect(validationRes.message).not.toBe('Internal deterministic engine error.');
      }
    });
  });

  describe('Gen-8 P2-1 & P2-2: Production CORS Origins, West Validation Anchoring, and 404 Action Sanitization', () => {
    it('workers/vanmenh-ai/wrangler.toml [vars] ALLOWED_ORIGINS contains ZERO localhost or loopback origins', () => {
      const wranglerPath = resolve('workers/vanmenh-ai/wrangler.toml');
      const toml = readFileSync(wranglerPath, 'utf8');
      const varsMatch = /\[vars\][\s\S]*?ALLOWED_ORIGINS\s*=\s*"([^"]+)"/.exec(toml);
      expect(varsMatch, 'Expected [vars] ALLOWED_ORIGINS in wrangler.toml').not.toBeNull();
      const origins = varsMatch![1]!
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      expect(origins.length).toBeGreaterThan(0);
      for (const origin of origins) {
        expect(origin, `Disallowed non-HTTPS or localhost origin in wrangler.toml: ${origin}`).toMatch(
          /^https:\/\//,
        );
        expect(origin.toLowerCase()).not.toContain('localhost');
        expect(origin).not.toContain('127.0.0.1');
        expect(origin).not.toContain('0.0.0.0');
      }
    });

    it('api/west/[action].ts rejects stack/WASM/env/newline/non-anchored "must be" errors while preserving anchored validation errors', async () => {
      const validNatalBody = {
        date: '1995-06-15',
        time: '12:00',
        latitudeDeg: 21.0285,
        longitudeDeg: 105.8542,
      };

      const unsafeThrownErrors = [
        new Error('WASM panicked: pointer must be aligned at cast (file.js:10:2)'),
        new Error('RECT_TOKEN_SECRET must be set in production'),
        new Error('transitUtcIso must be valid\nSecond line stack leak'),
        new Error('Internal buffer size must be positive'),
        new Error('natal.date must be valid at eval (node_modules/x.js:1:1)'),
        new Error(`transitUtcIso must be ${'x'.repeat(250)}`),
      ];

      for (const err of unsafeThrownErrors) {
        resetRateLimitStore();
        const wasmEngine = getSovanaWasmEngine();
        const spy = vi.spyOn(wasmEngine, 'vanmenhDispatch').mockImplementationOnce(() => {
          throw err;
        });
        const res = await westRoute.fetch(
          new Request('http://localhost/api/west/natal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(validNatalBody),
          }),
        );
        spy.mockRestore();
        const json = (await res.json()) as {
          error?: { code?: string; message?: string };
        };
        expect(json.error).toBeDefined();
        if (err.message.length > 240) {
          // Oversized anchored prefix falls back to generic validation message
          expect(res.status).toBe(400);
          expect(json.error?.code).toBe('VALIDATION_ERROR');
          expect(json.error?.message).toBe('Invalid Western/Vedic astrology input.');
        } else {
          expect(res.status, `Unsafe error should return 500: ${err.message}`).toBe(500);
          expect(json.error?.code).toBe('INTERNAL_ERROR');
          expect(json.error?.message).toBe('Failed to compute Western chart.');
        }
        expect(json.error?.message).not.toContain('WASM');
        expect(json.error?.message).not.toContain('RECT_TOKEN_SECRET');
        expect(json.error?.message).not.toContain('Second line');
        expect(json.error?.message).not.toContain('Internal buffer');
      }

      // Unsafe message returned by validateWestNatalRequest is sanitized to generic message
      resetRateLimitStore();
      const wasmEngine = getSovanaWasmEngine();
      const valSpy = vi.spyOn(wasmEngine, 'vanmenhDispatch').mockImplementationOnce(() =>
        JSON.stringify({
          ok: false,
          message: 'GEMINI_API_KEY must be set in process.env',
        }),
      );
      const unsafeValRes = await westRoute.fetch(
        new Request('http://localhost/api/west/natal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validNatalBody),
        }),
      );
      valSpy.mockRestore();
      expect(unsafeValRes.status).toBe(400);
      const unsafeValJson = (await unsafeValRes.json()) as {
        error?: { message?: string };
      };
      expect(unsafeValJson.error?.message).toBe('Invalid Western/Vedic astrology input.');

      // Real anchored validation error (invalid transitUtcIso) is preserved cleanly as 400
      resetRateLimitStore();
      const validAnchoredRes = await westRoute.fetch(
        new Request('http://localhost/api/west/transits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            natal: validNatalBody,
            transitUtcIso: 'not-a-valid-iso-date',
          }),
        }),
      );
      expect(validAnchoredRes.status).toBe(400);
      const validAnchoredJson = (await validAnchoredRes.json()) as {
        error?: { message?: string };
      };
      expect(validAnchoredJson.error?.message).toBe(
        'transitUtcIso must be a valid ISO-8601 UTC timestamp.',
      );
    });

    it('api/expert/[action].ts and api/west/[action].ts sanitize control chars and truncate unknown action in 404 messages', async () => {
      const longAction = `${'a'.repeat(55)}_extra`;
      const expertLongRes = await expertAskRoute.fetch(
        new Request(`http://localhost/api/expert/${longAction}`, { method: 'POST' }),
      );
      expect(expertLongRes.status).toBe(404);
      const expertLongJson = (await expertLongRes.json()) as { error?: { message?: string } };
      expect(expertLongJson.error?.message).toBe(`Unknown expert action: ${'a'.repeat(40)}.`);

      const dirtyAction = encodeURIComponent('bad\r\n<script>alert(1)</script>\x00action');
      const expertDirtyRes = await expertAskRoute.fetch(
        new Request(`http://localhost/api/expert/[action]?action=${dirtyAction}`, {
          method: 'POST',
        }),
      );
      expect(expertDirtyRes.status).toBe(404);
      const expertDirtyJson = (await expertDirtyRes.json()) as { error?: { message?: string } };
      expect(expertDirtyJson.error?.message).toBe('Unknown expert action: badscriptalert1scriptaction.');
      expect(expertDirtyJson.error?.message).not.toMatch(/[\r\n\x00<>()]/);

      const onlySymbols = encodeURIComponent('\r\n<>/\\!@#$%');
      const expertMissingRes = await expertAskRoute.fetch(
        new Request(`http://localhost/api/expert/[action]?action=${onlySymbols}`, {
          method: 'POST',
        }),
      );
      expect(expertMissingRes.status).toBe(404);
      const expertMissingJson = (await expertMissingRes.json()) as { error?: { message?: string } };
      expect(expertMissingJson.error?.message).toBe('Unknown expert action: (missing).');

      const westDirtyRes = await westRoute.fetch(
        new Request(`http://localhost/api/west/[action]?action=${dirtyAction}`, {
          method: 'POST',
        }),
      );
      expect(westDirtyRes.status).toBe(404);
      const westDirtyJson = (await westDirtyRes.json()) as { error?: { message?: string } };
      expect(westDirtyJson.error?.message).toBe(
        'Unknown Western astrology action: badscriptalert1scriptaction.',
      );
      expect(westDirtyJson.error?.message).not.toMatch(/[\r\n\x00<>()]/);
    });
  });
});
