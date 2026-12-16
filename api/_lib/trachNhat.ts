import {
  findAuspiciousDates,
  type ElectionalPersonalProfile,
  type FindAuspiciousDatesResult,
} from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import {
  canonicalizeBirthInputForInvariant,
  shouldEnforceInvariantOnly,
} from './invariantSanitizer.js';
import { resolveChartTime } from './readingHour.js';
import type { ValidatedTrachNhatRequest } from './validation.js';

export interface ServerTrachNhatPersonalSummary {
  natalYearCanChi: string;
  natalDayCanChi: string;
  dayMasterVi: string;
  dungThanElementVi: string | null;
  hyThanElementVi: string | null;
  kyThanElementsVi: string[];
  menhBranchVi: string;
  hourUnknown?: boolean;
  caveatVi?: string;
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
    const canonicalBirthInput = canonicalizeBirthInputForInvariant(req.birthInput, isInvariant);
    const { effectiveTemporal } = resolveChartTime(
      canonicalBirthInput,
      canonicalBirthInput.lockedShichenBranch,
      isInvariant,
    );

    const chart = compileChartIR({
      temporal: effectiveTemporal,
      gender: canonicalBirthInput.gender,
      targetYear: canonicalBirthInput.targetYear,
      ...(canonicalBirthInput.activeSilo === 'bac-phai-phi-tinh'
        ? { includeBacPhaiPhiTinh: true }
        : {}),
    });

    if (isInvariant) {
      // Classical Bát Tự invariant: never infer Thân Vượng/Nhược or Dụng Thần without the hour pillar.
      // Restrict personalization to safe Year-Branch + Day-Master / Day-Branch clash & harmony checks only.
      personal = {
        natalYearStemIndex: effectiveTemporal.pillars.baziYearPillar.stemIndex,
        natalYearBranchIndex: effectiveTemporal.pillars.baziYearPillar.branchIndex,
        natalDayStemIndex: effectiveTemporal.pillars.dayPillar.stemIndex,
        natalDayBranchIndex: effectiveTemporal.pillars.dayPillar.branchIndex,
      };

      personalProfile = {
        natalYearCanChi: effectiveTemporal.pillars.baziYearPillar.labelVi,
        natalDayCanChi: effectiveTemporal.pillars.dayPillar.labelVi,
        dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
        dungThanElementVi: null,
        hyThanElementVi: null,
        kyThanElementsVi: [],
        menhBranchVi: '',
        hourUnknown: true,
        caveatVi:
          'Chưa có giờ sinh xác thực nên không luận Thân Vượng/Nhược hay Dụng Thần (thiếu trụ Giờ); chỉ đối chiếu xung/hợp theo Niên chi và Nhật trụ.',
      };
    } else {
      const activeSheet =
        canonicalBirthInput.activeSilo === 'toan-thu'
          ? chart.ziweiToanThu
          : canonicalBirthInput.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
            ? chart.ziweiBacPhaiPhiTinh
            : chart.ziweiNamPhai;
      const dungThan = chart.bazi.dungThanSynthesis ?? chart.bazi.phuUcDungThan;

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
