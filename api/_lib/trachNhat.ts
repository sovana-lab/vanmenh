import {
  findAuspiciousDates,
  normalizeBirthTemporal,
  type ElectionalPersonalProfile,
  type FindAuspiciousDatesResult,
} from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import {
  canonicalizeBirthInputForInvariant,
  projectInvariantThreePillarBazi,
  shouldEnforceInvariantOnly,
} from './invariantSanitizer.js';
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
    const isInvariant = shouldEnforceInvariantOnly({
      input: req.birthInput,
      reqRectStatus: null,
      resolvedRectStatus: null,
      lockedBranch: req.birthInput.lockedShichenBranch,
    });
    const effectiveBirthInput = canonicalizeBirthInputForInvariant(req.birthInput);
    const { migrationDestination: _ignored, ...baseInput } =
      makeBaseNormalizeInput(effectiveBirthInput);
    const baseTemporal = normalizeBirthTemporal(baseInput);
    const effectiveBranch =
      !isInvariant && effectiveBirthInput.lockedShichenBranch !== null
        ? effectiveBirthInput.lockedShichenBranch
        : baseTemporal.trueSolarTime.shichenBranch;
    const effectiveTemporal = adjustTemporalToTargetShichen(
      baseInput,
      baseTemporal,
      effectiveBranch,
    );

    const chart = compileChartIR({
      temporal: effectiveTemporal,
      gender: effectiveBirthInput.gender,
      targetYear: effectiveBirthInput.targetYear,
      ...(effectiveBirthInput.activeSilo === 'bac-phai-phi-tinh'
        ? { includeBacPhaiPhiTinh: true }
        : {}),
    });
    const activeSheet =
      effectiveBirthInput.activeSilo === 'toan-thu'
        ? chart.ziweiToanThu
        : effectiveBirthInput.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
          ? chart.ziweiBacPhaiPhiTinh
          : chart.ziweiNamPhai;
    const baziForPersonal = isInvariant ? projectInvariantThreePillarBazi(chart.bazi) : chart.bazi;
    const dungThan = baziForPersonal.dungThanSynthesis ?? baziForPersonal.phuUcDungThan;

    personal = {
      natalYearStemIndex: effectiveTemporal.pillars.baziYearPillar.stemIndex,
      natalYearBranchIndex: effectiveTemporal.pillars.baziYearPillar.branchIndex,
      natalDayStemIndex: effectiveTemporal.pillars.dayPillar.stemIndex,
      natalDayBranchIndex: effectiveTemporal.pillars.dayPillar.branchIndex,
      dungThanElementVi: dungThan.dungThanElementVi,
      hyThanElementVi: dungThan.hyThanElementVi,
      kyThanElementsVi: dungThan.kyThanElementsVi,
      ...(isInvariant ? {} : { menhBranchIndex: activeSheet.menhBranch }),
    };

    personalProfile = {
      natalYearCanChi: effectiveTemporal.pillars.baziYearPillar.labelVi,
      natalDayCanChi: effectiveTemporal.pillars.dayPillar.labelVi,
      dayMasterVi: `${baziForPersonal.dayMasterStemVi} (${baziForPersonal.dayMasterElementVi})`,
      dungThanElementVi: dungThan.dungThanElementVi,
      hyThanElementVi: dungThan.hyThanElementVi,
      kyThanElementsVi: dungThan.kyThanElementsVi,
      menhBranchVi: isInvariant ? '' : (activeSheet.palaces[activeSheet.menhBranch]?.branchVi ?? ''),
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
