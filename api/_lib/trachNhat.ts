import {
  findAuspiciousDates,
  normalizeBirthTemporal,
  type ElectionalPersonalProfile,
  type FindAuspiciousDatesResult,
} from '@sovana/geo-time';
import { compileChartIR } from '@sovana/kernel';
import {
  adjustTemporalToTargetShichen,
  makeBaseNormalizeInput,
} from './rectification.js';
import type { ValidatedTrachNhatRequest } from './validation.js';

export interface ServerTrachNhatPersonalSummary {
  natalYearCanChi: string;
  natalDayCanChi: string;
  dayMasterVi: string;
  dungThanElementVi: string;
  hyThanElementVi: string;
  kyThanElementsVi: string[];
  menhBranchVi: string;
}

export interface ServerTrachNhatReport extends FindAuspiciousDatesResult {
  personalProfile?: ServerTrachNhatPersonalSummary;
}

export function computeServerTrachNhat(req: ValidatedTrachNhatRequest): ServerTrachNhatReport {
  let personal: ElectionalPersonalProfile | undefined;
  let personalProfile: ServerTrachNhatPersonalSummary | undefined;

  if (req.birthInput) {
    const baseInput = makeBaseNormalizeInput(req.birthInput);
    const baseTemporal = normalizeBirthTemporal(baseInput);
    const effectiveBranch =
      req.birthInput.lockedShichenBranch !== null
        ? req.birthInput.lockedShichenBranch
        : baseTemporal.trueSolarTime.shichenBranch;
    const effectiveTemporal = adjustTemporalToTargetShichen(
      baseInput,
      baseTemporal,
      effectiveBranch,
    );

    const chart = compileChartIR({
      temporal: effectiveTemporal,
      gender: req.birthInput.gender,
      targetYear: req.birthInput.targetYear,
    });
    const activeSheet =
      req.birthInput.activeSilo === 'toan-thu' ? chart.ziweiToanThu : chart.ziweiNamPhai;
    const dungThan = chart.bazi.phuUcDungThan;

    personal = {
      natalYearStemIndex: effectiveTemporal.pillars.baziYearPillar.stemIndex,
      natalYearBranchIndex: effectiveTemporal.pillars.baziYearPillar.branchIndex,
      natalDayStemIndex: effectiveTemporal.pillars.dayPillar.stemIndex,
      natalDayBranchIndex: effectiveTemporal.pillars.dayPillar.branchIndex,
      dungThanElementVi: dungThan.dungThanElementVi,
      hyThanElementVi: dungThan.hyThanElementVi,
      kyThanElementsVi: dungThan.kyThanElementsVi,
      menhBranchIndex: activeSheet.menhBranch,
    };

    personalProfile = {
      natalYearCanChi: effectiveTemporal.pillars.baziYearPillar.labelVi,
      natalDayCanChi: effectiveTemporal.pillars.dayPillar.labelVi,
      dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
      dungThanElementVi: dungThan.dungThanElementVi,
      hyThanElementVi: dungThan.hyThanElementVi,
      kyThanElementsVi: dungThan.kyThanElementsVi,
      menhBranchVi: activeSheet.palaces[activeSheet.menhBranch]?.branchVi ?? '',
    };
  }

  const result = findAuspiciousDates({
    startDate: req.startDate,
    endDate: req.endDate,
    activity: req.activity,
    location: req.location,
    calendarMode: req.calendarMode,
    topN: req.topN,
    ...(personal ? { personal } : {}),
  });

  return {
    ...result,
    ...(personalProfile ? { personalProfile } : {}),
  };
}
