import { compileChartIR } from 'sovana-kernel';
import { evaluateHopBan, type HopBanReportIR } from 'sovana-solver';
import { canonicalizeBirthInputForInvariant } from './invariantSanitizer.js';
import { resolveChartTime } from './readingHour.js';
import type { ValidatedBirthInput, ValidatedHopBanRequest } from './validation.js';

function compileValidatedChart(
  input: ValidatedBirthInput,
  targetYear: number,
  includeBacPhaiPhiTinh: boolean,
) {
  const effectiveInput = canonicalizeBirthInputForInvariant(input);
  const { effectiveTemporal: temporal } = resolveChartTime(effectiveInput);
  return compileChartIR({
    temporal,
    gender: effectiveInput.gender,
    targetYear,
    ...(includeBacPhaiPhiTinh ? { includeBacPhaiPhiTinh: true } : {}),
  });
}

export function computeServerHopBan(
  req: ValidatedHopBanRequest,
): HopBanReportIR & { mode?: ValidatedHopBanRequest['mode'] } {
  const needBacPhai = req.activeSilo === 'bac-phai-phi-tinh';
  const chartA = compileValidatedChart(req.personA, req.targetYear, needBacPhai);
  const chartB = compileValidatedChart(req.personB, req.targetYear, needBacPhai);
  const report = evaluateHopBan(chartA, chartB, {
    silo: req.activeSilo,
    targetYear: req.targetYear,
    labelA: req.personA.fullName.trim() || 'Người thứ nhất (A)',
    labelB: req.personB.fullName.trim() || 'Người thứ hai (B)',
  });
  return req.mode ? { ...report, mode: req.mode } : report;
}
