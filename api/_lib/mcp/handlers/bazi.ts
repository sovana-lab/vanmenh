import type { BaziChartIR, BaziPillarDetailIR } from 'sovana-kernel';
import { resolveEffectiveBaziDungThan } from '../../../../shared/engine/helpers/baziPolicyGuard.js';
import { executeAgentOracleAction } from '../../agentOracle.js';
import { BRANCH_ELEMENTS, STEM_ELEMENTS, type FiveElementVi } from '../../starMetadata.js';
import { ensureKernelReady, ensureSolverReady, ensureZhouyiReady } from '../lazyLoaders.js';
import {
  okResult,
  toolError,
  toOracleBirthPayload,
  type McpToolCallOutcome,
} from './shared.js';

export function mapEvidenceBaziPillar(roleVi: string, detail: BaziPillarDetailIR) {
  return {
    roleVi,
    stemVi: detail.pillar.stemVi,
    branchVi: detail.pillar.branchVi,
    stemElement: (STEM_ELEMENTS[detail.pillar.stemIndex] ?? 'Thổ') as FiveElementVi,
    branchElement: (BRANCH_ELEMENTS[detail.pillar.branchIndex] ?? 'Thổ') as FiveElementVi,
    tenGodStemVi: detail.stemTenGod,
    napAmVi: detail.napAmVi,
    trangSinhVi: detail.trangSinhVi,
    tuanKhongVi: detail.tuanKhongVi.join('·'),
    hiddenStems: detail.hiddenStems.map((hs) => ({
      stemVi: hs.stemVi,
      elementVi: (STEM_ELEMENTS[hs.stemIndex] ?? 'Thổ') as FiveElementVi,
      tenGodVi: hs.tenGod,
      weightPct: Math.round(hs.weightBps / 10),
    })),
  };
}

export function normalizeEffectiveBaziForMcp(b: BaziChartIR): BaziChartIR {
  const dayMasterElement = (STEM_ELEMENTS[b.dayMasterStemIndex] ?? b.dayMasterElementVi ?? 'Thổ') as FiveElementVi;
  const effective = resolveEffectiveBaziDungThan({
    dayMasterStemVi: b.dayMasterStemVi,
    dayMasterElement,
    strengthClass: b.strengthClass,
    yearPillar: b.yearPillar,
    monthPillar: b.monthPillar,
    dayPillar: b.dayPillar,
    hourPillar: b.hourPillar,
    phuUcDungThan: b.phuUcDungThan,
    dungThanSynthesis: b.dungThanSynthesis,
    strengthBreakdown: b.strengthBreakdown as unknown as Record<string, unknown>,
  });

  const dungThanSynthesis = b.dungThanSynthesis
    ? {
        ...b.dungThanSynthesis,
        priorityMode: (effective.priorityMode ??
          b.dungThanSynthesis.priorityMode) as BaziChartIR['dungThanSynthesis']['priorityMode'],
        dungThanElementVi: effective.dungThanElementVi ?? b.dungThanSynthesis.dungThanElementVi,
        hyThanElementVi: effective.hyThanElementVi ?? b.dungThanSynthesis.hyThanElementVi,
        kyThanElementsVi:
          effective.kyThanElementsVi.length > 0
            ? [...effective.kyThanElementsVi]
            : b.dungThanSynthesis.kyThanElementsVi,
        specialPattern:
          effective.specialPattern as BaziChartIR['dungThanSynthesis']['specialPattern'],
        benhDuocSummaryVi: effective.benhDuocSummaryVi || b.dungThanSynthesis.benhDuocSummaryVi,
      }
    : b.dungThanSynthesis;

  const phuUcDungThan = b.phuUcDungThan
    ? {
        ...b.phuUcDungThan,
        method: (effective.method ??
          b.phuUcDungThan.method) as BaziChartIR['phuUcDungThan']['method'],
        dungThanElementVi: effective.dungThanElementVi ?? b.phuUcDungThan.dungThanElementVi,
        hyThanElementVi: effective.hyThanElementVi ?? b.phuUcDungThan.hyThanElementVi,
        kyThanElementsVi:
          effective.kyThanElementsVi.length > 0
            ? [...effective.kyThanElementsVi]
            : b.phuUcDungThan.kyThanElementsVi,
        summaryVi:
          effective.wasDowngradedFromFalseTong ||
          effective.isTrueTongCach ||
          (effective.wasHyThanReconciled &&
            b.phuUcDungThan.hyThanElementVi !== effective.hyThanElementVi)
            ? effective.benhDuocSummaryVi || b.phuUcDungThan.summaryVi
            : b.phuUcDungThan.summaryVi,
      }
    : b.phuUcDungThan;

  const strengthBreakdown =
    b.strengthBreakdown && effective.wasDowngradedFromFalseTong
      ? {
          ...b.strengthBreakdown,
          specialPattern: 'NONE' as BaziChartIR['strengthBreakdown']['specialPattern'],
          specialPatternLabelVi: 'Bình thường (Chính Cách)',
        }
      : b.strengthBreakdown;

  return {
    ...b,
    dungThanSynthesis,
    phuUcDungThan,
    strengthBreakdown,
  };
}

export function compactBaziInteractions(inter: BaziChartIR['interactions']) {
  return {
    branchInteractions: inter.branchInteractions.map((bi) => ({
      kind: bi.kind,
      branchesVi: bi.branchesVi,
      positions: bi.positions,
      ...(bi.resultElementVi ? { resultElementVi: bi.resultElementVi } : {}),
      ...(bi.subtype ? { subtype: bi.subtype } : {}),
      ...(bi.hoaStatus ? { hoaStatus: bi.hoaStatus } : {}),
      ...(bi.overriddenByLucHop ? { overriddenByLucHop: true } : {}),
    })),
    stemInteractions: inter.stemInteractions.map((si) => ({
      kind: si.kind,
      stemsVi: si.stemsVi,
      positions: si.positions,
      ...(si.resultElementVi ? { resultElementVi: si.resultElementVi } : {}),
      ...(si.hoaStatus ? { hoaStatus: si.hoaStatus } : {}),
      ...(si.isAdjacent ? { isAdjacent: true } : {}),
    })),
    summaryTags: inter.summaryTags,
  };
}

export async function handleCastLiuyaoIching(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureKernelReady();
  try {
    await ensureZhouyiReady();
  } catch {
    // Graceful fallback: executeAgentOracleAction handles missing zhouyi_64.json cleanly
  }
  const { createdAt, ...restArgs } = args;
  const res = executeAgentOracleAction({
    ...restArgs,
    ...(restArgs.timestamp === undefined && createdAt !== undefined ? { timestamp: createdAt } : {}),
    action: 'iching',
  });
  if (!res.ok) return toolError(res.message);
  return okResult('cast_liuyao_iching', res.payload);
}

export async function handleAnalyzeHopBanSynastry(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureSolverReady();
  const school = [args.activeSilo, args.school, args.silo].find(
    (v) => v !== undefined && v !== null && v !== '',
  );
  const normA = toOracleBirthPayload(args.personA ?? args.agentA, 'Person A');
  if (!normA.ok) return toolError(`personA: ${normA.message}`);
  const normB = toOracleBirthPayload(args.personB ?? args.agentB, 'Person B');
  if (!normB.ok) return toolError(`personB: ${normB.message}`);
  const res = executeAgentOracleAction({
    action: 'synastry',
    agentA: normA.value,
    agentB: normB.value,
    ...(school !== undefined ? { school } : {}),
    ...(args.mode !== undefined ? { mode: args.mode } : {}),
    ...(args.targetYear !== undefined ? { targetYear: args.targetYear } : {}),
  });
  if (!res.ok) return toolError(res.message);
  return okResult('analyze_hop_ban_synastry', res.payload);
}
