import { describe, expect, it } from 'vitest';
import { compileChartIR } from 'sovana-kernel';
import 'sovana-geo-time/data';
import { evaluateRulesDAG, type RuleIR } from 'sovana-solver';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcp/registry.js';
import { buildReadingEvidencePacket } from '../../api/_lib/readingEvidenceBuilder.js';

describe('verify_or_reconstruct_chart MCP tool & defeater evidence mapping', () => {
  it('registers verify_or_reconstruct_chart with strict additionalProperties: false and no image payload keys', () => {
    const tool = REMOTE_MCP_TOOLS.find((t) => t.name === 'verify_or_reconstruct_chart');
    expect(tool).toBeDefined();
    expect(tool!.inputSchema.additionalProperties).toBe(false);
    const props = (tool!.inputSchema.properties ?? {}) as Record<string, unknown>;
    expect(props).not.toHaveProperty('image');
    expect(props).not.toHaveProperty('imageBase64');
    expect(props).not.toHaveProperty('base64');
  });

  it('rejects raw/base64 image payloads in verify_or_reconstruct_chart', async () => {
    const res = await executeMcpTool('verify_or_reconstruct_chart', {
      palaces: [],
      imageBase64: 'data:image/png;base64,iVBORw0KGgo=',
    });
    expect(res.ok).toBe(false);

    const ir = compileChartIR({
      birth: { year: 1990, month: 1, day: 1, hour: 12, minute: 0, location: 'Hà Nội' },
      gender: 'male',
    });
    const palaces = ir.ziweiNamPhai.palaces.map((p, i) => ({
      branchIndex: i,
      palaceName: p.palaceName,
      majorStars: [{ name: 'data:image/png;base64,AAAA' }],
    }));
    const resDataUrl = await executeMcpTool('verify_or_reconstruct_chart', { palaces });
    expect(resDataUrl.ok).toBe(false);
    if (!resDataUrl.ok) {
      expect(resDataUrl.message).toMatch(/forbidden/i);
    }
  });

  it('executes RECONSTRUCTED_FROM_BIRTH, VISUAL_STRUCTURAL_ONLY, and NEEDS_CLARIFICATION with Vietnamese markdown', async () => {
    const ir = compileChartIR({
      birth: { year: 1990, month: 1, day: 1, hour: 12, minute: 0, location: 'Hà Nội' },
      gender: 'male',
    });
    const palaces = ir.ziweiNamPhai.palaces.map((p, i) => ({
      branchIndex: i,
      palaceName: p.palaceName,
      stemIndex: p.stemIndex,
      isMenh: i === ir.ziweiNamPhai.menhBranch,
      isThan: i === ir.ziweiNamPhai.thanBranch,
      tuanTrung: p.tuanTrung,
      trietLo: p.trietLo,
      voChinhDieu: p.voChinhDieu,
      majorStars: p.majorStars.map((s) => ({
        name: s.name,
        ...(s.brightness ? { brightness: s.brightness } : {}),
      })),
    }));

    const reconstructed = await executeMcpTool('verify_or_reconstruct_chart', {
      palaces,
      birthDate: '1990-01-01',
      birthHour: 12,
      birthMinute: 0,
      gender: 'male',
      location: 'Hà Nội',
    });
    expect(reconstructed.ok).toBe(true);
    if (reconstructed.ok) {
      expect(reconstructed.structuredContent.status).toBe('RECONSTRUCTED_FROM_BIRTH');
      expect(reconstructed.markdown).toContain('RECONSTRUCTED_FROM_BIRTH');
      expect(reconstructed.markdown).toContain('Sai Lệch OCR');
    }

    const visualOnly = await executeMcpTool('verify_or_reconstruct_chart', { palaces });
    expect(visualOnly.ok).toBe(true);
    if (visualOnly.ok) {
      expect(visualOnly.structuredContent.status).toBe('VISUAL_STRUCTURAL_ONLY');
      expect(visualOnly.markdown).toContain('VISUAL_STRUCTURAL_ONLY');
    }

    const badPalaces = palaces.map((p, i) =>
      i === 0 ? { ...p, majorStars: [{ name: 'Tử Vi' }] } : p,
    );
    const needsClarification = await executeMcpTool('verify_or_reconstruct_chart', {
      palaces: badPalaces,
      birthDate: '1990-01-01',
      birthHour: 12,
      birthMinute: 0,
      gender: 'male',
      location: 'Hà Nội',
    });
    expect(needsClarification.ok).toBe(true);
    if (needsClarification.ok) {
      expect(needsClarification.structuredContent.status).toBe('NEEDS_CLARIFICATION');
      expect(needsClarification.markdown).toContain('NEEDS_CLARIFICATION');
      expect(needsClarification.markdown).toContain('Lý Do Cần Xác Minh');
    }
  });

  it('forwards defeaters in sovana-solver and maps applied_defeaters into blockedOrAbstained without removing matchedRules', () => {
    const ir = compileChartIR({
      birth: { year: 1990, month: 1, day: 1, hour: 12, minute: 0, location: 'Hà Nội' },
      gender: 'male',
    });
    const rulesWithDefeater = [
      {
        id: 'R1',
        silo: 'nam-phai',
        stratum: 1,
        domain: 'menh',
        polarity: 'CAT',
        when: { op: 'year_stem_in', stems: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
        claimVi: 'c1',
        classicalSource: 's1',
      },
      {
        id: 'R2',
        silo: 'nam-phai',
        stratum: 1,
        domain: 'menh',
        polarity: 'HUNG',
        when: { op: 'year_stem_in', stems: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
        defeaters: [
          {
            targetRuleId: 'R1',
            kind: 'rebut',
            reasonVi: 'Bị sát tinh chế ước trong test',
          },
        ],
        claimVi: 'c2',
        classicalSource: 's2',
      },
    ] as unknown as RuleIR[];

    const report = evaluateRulesDAG(ir, rulesWithDefeater) as unknown as {
      nodes: Array<{ nodeId: string }>;
      appliedDefeaters?: Array<{ targetRuleId: string; defeaterRuleId: string; reasonVi: string }>;
    };
    expect(report.nodes.map((n) => n.nodeId)).toContain('R1');
    expect(report.appliedDefeaters?.some((d) => d.targetRuleId === 'R1')).toBe(true);

    const mockBundle = {
      effectiveShichenBranch: 6,
      activeSheet: {
        silo: 'nam-phai',
        menhBranch: 0,
        thanBranch: 0,
        palacesByBranch: Array.from({ length: 12 }, (_, idx) => ({
          branchIndex: idx,
          branchVi: 'Tý',
          palaceName: idx === 0 ? 'Mệnh' : 'Phụ Mẫu',
          voChinhDieu: false,
          tuanTrung: false,
          trietLo: false,
          majorStars: idx === 0 ? [{ name: 'Tử Vi', brightness: 'Miếu' }] : [],
          minorStars: [],
          borrowedMajorStars: [],
        })),
      },
      solverReport: {
        applied_defeaters: [
          {
            defeater_rule_id: 'R2',
            target_rule_id: 'TB01-MENH',
            blocker_code: 'sat_tinh',
            reason_vi: 'Bị sát tinh chế ước trong test',
            palace: 'Mệnh',
          },
        ],
      },
    };

    const packetWithout = buildReadingEvidencePacket(
      { ...mockBundle, solverReport: undefined },
      'ban-than',
    );
    const packetWith = buildReadingEvidencePacket(mockBundle, 'ban-than');

    expect(packetWith.matchedRules).toEqual(packetWithout.matchedRules);
    expect(packetWith.blockedOrAbstained.length).toBe(
      packetWithout.blockedOrAbstained.length + 1,
    );
    expect(packetWith.blockedOrAbstained).toContainEqual({
      ruleId: 'TB01-MENH',
      system: 'tuvi-nam-phai',
      palace: 'Mệnh',
      blockerCode: 'sat_tinh',
      reasonVi: 'Bị sát tinh chế ước trong test',
      status: 'blocked',
    });
  });
});
