import { normalizeBirthTemporal, type NormalizedBirthTemporal } from '@sovana/geo-time';
import { compileChartIR } from '@sovana/kernel';
import { evaluateHopBan, type HopBanReportIR } from '@sovana/solver';
import { adjustTemporalToTargetShichen, makeBaseNormalizeInput } from './rectification.js';
import type { ValidatedBirthInput, ValidatedHopBanRequest } from './validation.js';

function compileValidatedChart(input: ValidatedBirthInput, targetYear: number) {
  const baseInput = makeBaseNormalizeInput(input);
  let baseTemporal: NormalizedBirthTemporal;
  try {
    baseTemporal = normalizeBirthTemporal(baseInput);
  } catch {
    baseTemporal = normalizeBirthTemporal({
      ...baseInput,
      location: 'Hà Nội',
    });
  }
  const effectiveBranch =
    input.lockedShichenBranch !== null
      ? input.lockedShichenBranch
      : baseTemporal.trueSolarTime.shichenBranch;
  const temporal = adjustTemporalToTargetShichen(baseInput, baseTemporal, effectiveBranch);
  return compileChartIR({
    temporal,
    gender: input.gender,
    targetYear,
  });
}

export function computeServerHopBan(
  req: ValidatedHopBanRequest,
): HopBanReportIR & { mode?: ValidatedHopBanRequest['mode'] } {
  const chartA = compileValidatedChart(req.personA, req.targetYear);
  const chartB = compileValidatedChart(req.personB, req.targetYear);
  const report = evaluateHopBan(chartA, chartB, {
    silo: req.activeSilo,
    targetYear: req.targetYear,
    labelA: req.personA.fullName.trim() || 'Người thứ nhất (A)',
    labelB: req.personB.fullName.trim() || 'Người thứ hai (B)',
  });
  return req.mode ? { ...report, mode: req.mode } : report;
}
