import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR, detectStructuredPatterns } from 'sovana-kernel';
import { evaluateRulesDAG, type SolverReportIR } from 'sovana-solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import deepReadRoute, {
  buildGroundedDeepReadPrompt,
  type GroundedDeepReadPrompt,
  type GroundedVerifiedCitation,
} from '../../api/expert/[action].js';
import { ensureServerDataReady, getKbRuleMap, getKbRules } from '../../api/_lib/data.js';
import {
  assessBaziStrengthConsistency,
  computeExpertPalaceScores,
  isRuleConsistentWithBaziStrength,
  rankStructuralHierarchy,
} from '../../api/_lib/expertScoring.js';
import {
  buildCombinatorialSynthesisBrief,
  collectClassicalCitations,
  collectTechnicalSynthesisNotes,
  isEditorialSynthesisRule,
  isVerifiedClassicalRule,
} from '../../api/_lib/expertSynthesis.js';
import type { ExpertQaAnswer } from '../../api/_lib/expertTypes.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const SAMPLE_BIRTH_INPUT = {
  name: 'Nguyễn Thanh Thế',
  gender: 'male' as const,
  year: 2006,
  month: 8,
  day: 31,
  hour: 1,
  minute: 45,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Thái Bình',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

function makeDeepReadReq(body: Record<string, unknown>, method = 'POST'): Request {
  return new Request('http://localhost/api/expert/deep-read', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

describe('Phase 3 — Combinatorial Synthesis, Citation Discipline & Grounded Deep-Read API', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    delete process.env.GEMINI_API_KEY;
    delete process.env.ALLOW_BYOK_GEMINI;
  });

  it('strictly blocks editorial_synthesis and unverified rules from classical citations and labels them as technical synthesis', () => {
    const editorialRule: VanmenhRuleIR = {
      id: 'VM-BZ-SYN-TEST-1',
      silo: 'bazi',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'bazi_strength_is', value: 'THAN_VUONG' },
      claimVi: 'Tổng hợp kỹ thuật thử nghiệm cho cung Quan Lộc.',
      actionableAdviceVi: 'Giữ kỷ luật làm việc.',
      classicalSource: 'Tổng hợp kỹ thuật Vận Mệnh (chưa đối chiếu nguyên văn)',
      classicalStatus: 'editorial_synthesis',
      rarityPct: 25.0,
    };

    const unverifiedNoHanziRule: VanmenhRuleIR = {
      id: 'VM-NP-NOHANZI-TEST-1',
      silo: 'nam-phai',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'vo_chinh_dieu', palace: 'Quan Lộc', value: false },
      claimVi: 'Quy tắc chưa có nguyên văn Hán tự.',
      actionableAdviceVi: 'Theo dõi thêm.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên',
      classicalStatus: 'verified',
      rarityPct: 12.0,
    };

    const verifiedRule: VanmenhRuleIR = {
      id: 'VM-TT-VERIFIED-TEST-1',
      silo: 'toan-thu',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'vo_chinh_dieu', palace: 'Quan Lộc', value: false },
      claimVi: '[Toàn Thư] Tử Vi cư Quan Lộc chủ uy quyền lãnh đạo và nền tảng công danh vững.',
      actionableAdviceVi: 'Phát huy vai trò điều phối.',
      classicalSource: '紫微斗數全書 · 卷二 · 官祿宮',
      hanziOriginal: '紫微居官祿，主掌權柄。',
      classicalStatus: 'verified',
      rarityPct: 8.5,
    };

    expect(isEditorialSynthesisRule(editorialRule)).toBe(true);
    expect(isVerifiedClassicalRule(editorialRule)).toBe(false);
    expect(isVerifiedClassicalRule(unverifiedNoHanziRule)).toBe(false);
    expect(isVerifiedClassicalRule(verifiedRule)).toBe(true);

    const syntheticRuleMap = new Map<string, VanmenhRuleIR>([
      [editorialRule.id, editorialRule],
      [unverifiedNoHanziRule.id, unverifiedNoHanziRule],
      [verifiedRule.id, verifiedRule],
    ]);

    const syntheticSolverReport: SolverReportIR = {
      nodes: [
        {
          nodeId: editorialRule.id,
          silo: 'bazi',
          domain: 'quan',
          polarity: 'CAT',
          stratum: 1,
          claimVi: editorialRule.claimVi,
          actionableAdviceVi: editorialRule.actionableAdviceVi,
          classicalSource: editorialRule.classicalSource,
        },
        {
          nodeId: unverifiedNoHanziRule.id,
          silo: 'nam-phai',
          domain: 'quan',
          polarity: 'CAT',
          stratum: 1,
          claimVi: unverifiedNoHanziRule.claimVi,
          actionableAdviceVi: unverifiedNoHanziRule.actionableAdviceVi,
          classicalSource: unverifiedNoHanziRule.classicalSource,
        },
        {
          nodeId: verifiedRule.id,
          silo: 'toan-thu',
          domain: 'quan',
          polarity: 'CAT',
          stratum: 1,
          claimVi: verifiedRule.claimVi,
          actionableAdviceVi: verifiedRule.actionableAdviceVi,
          classicalSource: verifiedRule.classicalSource,
        },
      ],
    } as unknown as SolverReportIR;

    const citations = collectClassicalCitations({
      domains: ['quan'],
      solverReport: syntheticSolverReport,
      kbRuleMap: syntheticRuleMap,
      patterns: [],
      palaceNames: ['Quan Lộc'],
      fallbackAxioms: [],
      maxCount: 5,
    });

    expect(citations).toHaveLength(1);
    expect(citations[0]!.kind).toBe('kb_rule');
    expect(citations[0]!.hanziOriginal).toBe(verifiedRule.hanziOriginal);
    expect(citations.some((c) => c.quoteVi.includes('Tổng hợp kỹ thuật'))).toBe(false);

    const technicalNotes = collectTechnicalSynthesisNotes({
      domains: ['quan'],
      solverReport: syntheticSolverReport,
      kbRuleMap: syntheticRuleMap,
    });
    expect(technicalNotes).toHaveLength(1);
    expect(technicalNotes[0]!.ruleId).toBe(editorialRule.id);
    expect(technicalNotes[0]!.labelVi).toBe('Tổng hợp kỹ thuật');
    expect(technicalNotes[0]!.sourceVi).toContain('không phải trích dẫn cổ thư');
  });

  it('respects Bazi effectiveStrengthClass and isBorderline, filtering contradictory Thân Vượng vs Thân Nhược claims', () => {
    const temporal = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({ temporal, gender: 'male', targetYear: 2026 });

    // Create a borderline Bazi chart where effectiveStrengthClass is THAN_NHUOC (score near 5000)
    const borderlineWeakBazi = {
      ...chart.bazi,
      strengthClass: 'THAN_VUONG' as const,
      strengthBreakdown: {
        ...chart.bazi.strengthBreakdown,
        effectiveDayMasterScoreBps: 4750,
        effectiveStrengthClass: 'THAN_NHUOC' as const,
      },
    };

    const assessment = assessBaziStrengthConsistency(borderlineWeakBazi);
    expect(assessment.effectiveStrengthClass).toBe('THAN_NHUOC');
    expect(assessment.strengthLabelVi).toBe('Thân Nhược');
    expect(assessment.isBorderline).toBe(true);
    expect(assessment.borderlineNoteVi).toBeTruthy();

    const conflictingStrongRule: VanmenhRuleIR = {
      id: 'VM-BZ-CONFLICT-STRONG',
      silo: 'bazi',
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: { op: 'bazi_strength_is', value: 'THAN_VUONG' },
      claimVi: 'Bát Tự Thân Cường vượng quá cần tiết hao.',
      actionableAdviceVi: 'Vận động mạnh.',
      classicalSource: 'Tử Bình Chân Thuyên',
      hanziOriginal: '身強宜洩。',
      classicalStatus: 'verified',
    };

    const alignedWeakRule: VanmenhRuleIR = {
      id: 'VM-BZ-ALIGNED-WEAK',
      silo: 'bazi',
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
      claimVi: 'Bát Tự Thân Nhược cần Ấn Tỷ nâng đỡ dưỡng sức.',
      actionableAdviceVi: 'Nghỉ ngơi điều độ.',
      classicalSource: 'Tử Bình Chân Thuyên',
      hanziOriginal: '身弱宜生扶。',
      classicalStatus: 'verified',
    };

    expect(isRuleConsistentWithBaziStrength(conflictingStrongRule, 'THAN_NHUOC')).toBe(false);
    expect(isRuleConsistentWithBaziStrength(alignedWeakRule, 'THAN_NHUOC')).toBe(true);
    expect(isRuleConsistentWithBaziStrength(alignedWeakRule, 'THAN_VUONG')).toBe(false);

    const ruleMap = new Map<string, VanmenhRuleIR>([
      [conflictingStrongRule.id, conflictingStrongRule],
      [alignedWeakRule.id, alignedWeakRule],
    ]);
    const solverReport = {
      nodes: [
        {
          nodeId: conflictingStrongRule.id,
          silo: 'bazi',
          domain: 'tat_ach',
          polarity: 'CAT',
          stratum: 1,
          claimVi: conflictingStrongRule.claimVi,
          actionableAdviceVi: conflictingStrongRule.actionableAdviceVi,
          classicalSource: conflictingStrongRule.classicalSource,
        },
        {
          nodeId: alignedWeakRule.id,
          silo: 'bazi',
          domain: 'tat_ach',
          polarity: 'CAT',
          stratum: 1,
          claimVi: alignedWeakRule.claimVi,
          actionableAdviceVi: alignedWeakRule.actionableAdviceVi,
          classicalSource: alignedWeakRule.classicalSource,
        },
      ],
    } as unknown as SolverReportIR;

    const citations = collectClassicalCitations({
      domains: ['tat_ach'],
      solverReport,
      kbRuleMap: ruleMap,
      patterns: [],
      palaceNames: ['Tật Ách'],
      fallbackAxioms: [],
      bazi: borderlineWeakBazi,
      maxCount: 4,
    });

    expect(citations).toHaveLength(1);
    expect(citations[0]!.quoteVi).toContain('Thân Nhược');
    expect(citations.some((c) => /Thân Cường|Thân Vượng/i.test(c.quoteVi))).toBe(false);

    // Structural hierarchy check on real chart
    const scores = computeExpertPalaceScores(chart.ziweiNamPhai);
    const patterns = detectStructuredPatterns(chart.ziweiNamPhai);
    const hierarchy = rankStructuralHierarchy(chart.ziweiNamPhai, scores, patterns);
    expect(hierarchy.tamPhuongConvergence.focusPalaceName).toBe('Mệnh');
    expect(hierarchy.tamPhuongConvergence.tamHopPalaces).toHaveLength(2);
  });

  it('buildGroundedDeepReadPrompt embeds exact ChartIR facts, Zero-Hallucination lock rules, and only verified citations', () => {
    const temporal = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({ temporal, gender: 'male', targetYear: 2026 });
    const rules = getKbRules();
    const kbRuleMap = getKbRuleMap();
    const solverReport = evaluateRulesDAG(chart, rules, { careerCategory: 'general' });

    const brief = buildCombinatorialSynthesisBrief({
      chart,
      activeSheet: chart.ziweiNamPhai,
      solverReport,
      kbRuleMap,
      domains: ['menh', 'quan', 'tai'],
      activeSilo: 'nam-phai',
    });

    const mixedCitations: GroundedVerifiedCitation[] = [
      ...brief.verifiedRuleCitations.slice(0, 2),
      {
        ruleId: 'VM-FAKE-EDITORIAL',
        sourceVi: 'Tổng hợp kỹ thuật Vận Mệnh (chưa đối chiếu nguyên văn)',
        quoteVi: 'Không được phép xuất hiện trong trích dẫn cổ thư.',
        hanziOriginal: '假文',
        classicalStatus: 'editorial_synthesis',
      },
      {
        ruleId: 'VM-FAKE-NO-QUOTE',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
        quoteVi: 'Thiếu nguyên văn Hán tự và classicalQuoteVi.',
        classicalStatus: 'verified',
      },
    ];

    const prompt = buildGroundedDeepReadPrompt(
      chart,
      mixedCitations,
      'Sự nghiệp năm 2026 của tôi nên tập trung hướng nào?',
      { activeSilo: 'nam-phai', focusPalaceName: 'Quan Lộc' },
    );

    // Zero-Hallucination lock rules present in systemPrompt
    expect(prompt.systemPrompt).toContain('Zero-Hallucination');
    expect(prompt.systemPrompt).toContain('TUYỆT ĐỐI CẤM bịa thêm sao');
    expect(prompt.systemPrompt).toContain('effectiveStrengthClass');
    expect(prompt.systemPrompt).toContain('VERIFIED_CLASSICAL_CITATIONS');

    // Exact deterministic ChartIR facts embedded in userPrompt
    expect(prompt.userPrompt).toContain('[CHART_IR]');
    expect(prompt.userPrompt).toContain(chart.ziweiNamPhai.banMenhNapAmVi);
    expect(prompt.userPrompt).toContain(chart.ziweiNamPhai.cucNameVi);
    expect(prompt.userPrompt).toContain(chart.bazi.dayMasterStemVi);
    expect(prompt.userPrompt).toContain(brief.baziAssessment.effectiveStrengthClass);
    expect(prompt.userPrompt).toContain(brief.baziAssessment.dungThanElementVi);

    // Only verified citations pass through; editorial_synthesis and empty-quote entries are dropped
    expect(prompt.citedRuleIds).not.toContain('VM-FAKE-EDITORIAL');
    expect(prompt.citedRuleIds).not.toContain('VM-FAKE-NO-QUOTE');
    expect(prompt.userPrompt).not.toContain('VM-FAKE-EDITORIAL');
    expect(prompt.userPrompt).not.toContain('VM-FAKE-NO-QUOTE');
    expect(prompt.promptHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('POST /api/expert/deep-read returns deterministic_fallback cleanly (HTTP 200) when no GEMINI_API_KEY is set', async () => {
    delete process.env.GEMINI_API_KEY;

    const res = await deepReadRoute.fetch(
      makeDeepReadReq({
        birthInput: SAMPLE_BIRTH_INPUT,
        topicId: 'cong-danh',
        questionText: 'Năm 2026 tôi nên tập trung phát triển sự nghiệp theo hướng nào?',
      }),
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      mode: string;
      answer: ExpertQaAnswer;
      groundedPrompt: GroundedDeepReadPrompt;
      citedRuleIds: string[];
      promptHash: string;
    };

    expect(data.ok).toBe(true);
    expect(data.mode).toBe('deterministic_fallback');
    expect(data.answer.mode).toBe('FULL');
    expect(data.answer.verdictVi.length).toBeGreaterThan(20);
    expect(data.groundedPrompt.systemPrompt).toContain('Zero-Hallucination');
    expect(data.groundedPrompt.userPrompt).toContain('[CHART_IR]');
    expect(data.promptHash).toBe(data.groundedPrompt.promptHash);
    expect(data.citedRuleIds).toEqual(data.groundedPrompt.citedRuleIds);

    // Every citedRuleId must correspond to a real verified KB rule with hanziOriginal
    const kbMap = getKbRuleMap();
    for (const id of data.citedRuleIds) {
      const rule = kbMap.get(id);
      expect(rule, `citedRuleId ${id} must exist in KB`).toBeDefined();
      expect(rule!.classicalStatus).toBe('verified');
      expect(rule!.hanziOriginal?.trim().length ?? 0).toBeGreaterThan(0);
    }
  });

  it('enforces method validation (405), payload validation (400), and zero-hour-leak INVARIANT_ONLY in /api/expert/deep-read', async () => {
    const getRes = await deepReadRoute.fetch(makeDeepReadReq({}, 'GET'));
    expect(getRes.status).toBe(405);

    const badRes = await deepReadRoute.fetch(
      makeDeepReadReq({ birthInput: SAMPLE_BIRTH_INPUT, questionText: '   ' }),
    );
    expect(badRes.status).toBe(400);

    const invRes = await deepReadRoute.fetch(
      makeDeepReadReq({
        birthInput: {
          ...SAMPLE_BIRTH_INPUT,
          birthTimeMode: 'UNKNOWN',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        },
        rectAnswers: [],
        rectStatus: 'INVARIANT_INTERSECTION',
        topicId: 'suc-khoe',
        questionText: 'Theo Bát Tự tôi cần giữ sức khỏe thế nào?',
      }),
    );
    expect(invRes.status).toBe(200);
    const invData = (await invRes.json()) as {
      ok: boolean;
      mode: string;
      answer: ExpertQaAnswer;
      groundedPrompt: GroundedDeepReadPrompt;
    };
    expect(invData.ok).toBe(true);
    expect(invData.mode).toBe('deterministic_fallback');
    expect(invData.answer.mode).toBe('INVARIANT_ONLY');
    expect(invData.groundedPrompt.userPrompt).toContain('CHƯA KHÓA GIỜ SINH');
    expect(invData.groundedPrompt.userPrompt).not.toContain('[TỬ VI ĐẨU SỐ');
  });
});
