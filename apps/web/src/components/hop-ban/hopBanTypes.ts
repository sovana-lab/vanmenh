import type { BirthProfileState } from '../../lib/urlState';
import type {
  WebHopBanCrossPhiHoaFlight,
  WebHopBanMode,
  WebHopBanModeEvaluation,
  WebHopBanPersonSummary,
  WebHopBanPillarScore,
  WebHopBanReport,
} from '../../types/viewModels';

export type ExtendedHopBanMode = WebHopBanMode | 'BAN_BE_DONG_NGHIEP';
export type HopBanHourMode = 'EXACT_CLOCK' | 'RECTIFIED_BRANCH' | 'UNKNOWN_3_PILLAR';
export type HopBanPrecision = 'FULL_2_CHART' | 'INVARIANT_3_PILLAR';
export type HopBanPhiHoaLayer = 'SINH_NIEN' | 'CUNG_MENH' | 'CUNG_CHUYEN_TRACH' | 'LAI_NHAN_CUNG';

export interface ExtendedHopBanCrossPhiHoaFlight extends WebHopBanCrossPhiHoaFlight {
  sourceLayer?: HopBanPhiHoaLayer;
  sourcePalaceName?: string;
  isTuHoaCollision?: boolean;
  isSongKyCollision?: boolean;
  impactByMode?: Partial<Record<ExtendedHopBanMode, 'CAT' | 'TRUNG' | 'CANH_BAO'>>;
  noteByMode?: Partial<Record<ExtendedHopBanMode, string>>;
}

export interface ExtendedHopBanPillarScore extends WebHopBanPillarScore {
  applicable?: boolean;
}

export interface ExtendedHopBanModeEvaluation extends Omit<WebHopBanModeEvaluation, 'mode' | 'pillars'> {
  mode: ExtendedHopBanMode;
  pillars: ExtendedHopBanPillarScore[];
}

export interface ExtendedHopBanPersonSummary extends WebHopBanPersonSummary {
  noBocMajorStars?: string[];
  huynhDeMajorStars?: string[];
  kyThanElementsVi?: string[];
  dungThanPriorityMode?: string;
  specialPattern?: string;
  hasConfirmedHour?: boolean;
  lockedShichenBranch?: number | null;
  baziThreePillarsVi?: string;
}

export interface HopBanPalaceSuperposition {
  aMenhInBPalace: string;
  aThanInBPalace: string;
  bMenhInAPalace: string;
  bThanInAPalace: string;
  menhBranchRelationVi: string;
  notesVi: string[];
}

export interface HopBanBacPhaiAnalysis {
  personALaiNhanPalace: string;
  personBLaiNhanPalace: string;
  laiNhanCrossHighlightsVi: string[];
  tuHoaCollisionsVi: string[];
  songKyAlertsVi: string[];
}

export interface ExtendedHopBanReport
  extends Omit<
    WebHopBanReport,
    'mode' | 'personA' | 'personB' | 'crossPhiHoaFlights' | 'honNhan' | 'hopTac' | 'chaMeConCai'
  > {
  mode?: ExtendedHopBanMode;
  precision?: HopBanPrecision;
  precisionNoticeVi?: string;
  personA: ExtendedHopBanPersonSummary;
  personB: ExtendedHopBanPersonSummary;
  crossPhiHoaFlights: ExtendedHopBanCrossPhiHoaFlight[];
  layeredPhiHoaFlights?: Partial<Record<ExtendedHopBanMode, ExtendedHopBanCrossPhiHoaFlight[]>>;
  palaceSuperposition?: HopBanPalaceSuperposition | null;
  bacPhaiAnalysis?: HopBanBacPhaiAnalysis | null;
  honNhan: ExtendedHopBanModeEvaluation;
  hopTac: ExtendedHopBanModeEvaluation;
  chaMeConCai: ExtendedHopBanModeEvaluation;
  banBeDongNghiep?: ExtendedHopBanModeEvaluation;
}

export interface HopBanWorkspaceProps {
  currentProfile: BirthProfileState;
  savedProfiles?: BirthProfileState[];
  initialPartnerProfile?: BirthProfileState | null;
  /** Render natively inline inside the studio workspace (default true) without dialog chrome/backdrop. */
  inline?: boolean;
  /** Used by HopBanModal to abort pending requests and reset state when closing/reopening. */
  isActive?: boolean;
  /** Modal-only synchronous abort registration (fires immediately when modal closes even during exit animation). */
  registerAbortPending?: (fn: (() => void) | null) => void;
  /** Modal-only close handler (ignored when inline === true). */
  onClose?: () => void;
}

export interface CompactPersonForm {
  source: BirthProfileState;
  hourMode: HopBanHourMode;
  confirmed: boolean;
  hadInvalidatedLock: boolean;
  fullName: string;
  gender: 'male' | 'female';
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  birthLocation: string;
}

export interface ResolvedSolarCoords {
  year: number;
  month: number;
  day: number;
}

export const THREE_PILLAR_BANNER_DEFAULT =
  'Đang đối chiếu Bát Tự 3 trụ do thiếu giờ sinh — bổ sung giờ sinh để mở thêm 12 cung Tử Vi & Phi Tứ Hóa';

export const PHI_HOA_LAYER_LABELS: Record<HopBanPhiHoaLayer, string> = {
  SINH_NIEN: 'Sinh Niên',
  CUNG_MENH: 'Cung Mệnh',
  CUNG_CHUYEN_TRACH: 'Cung Chuyên Trách',
  LAI_NHAN_CUNG: 'Lai Nhân Cung',
};

export const SPECIAL_BAZI_RESONANCE_RE = /Thiên Hợp Địa Hợp|Song Hợp Trụ|Tam Hình/i;
export const BAZI_RESONANCE_DETAIL_RE =
  /Thiên Hợp Địa Hợp|Song Hợp Trụ|Tam Hình|Dụng Thần|Hỷ Thần|Nhật Chủ|Ngũ Hành/i;

export const ALL_MODES: readonly ExtendedHopBanMode[] = [
  'HON_NHAN',
  'HOP_TAC',
  'CHA_ME_CON_CAI',
  'BAN_BE_DONG_NGHIEP',
];

export const MODE_PRESET_LABELS: Record<ExtendedHopBanMode, string> = {
  HON_NHAN: 'Hôn Nhân / Vợ Chồng',
  HOP_TAC: 'Hợp Tác / Kinh Doanh',
  CHA_ME_CON_CAI: 'Cha Mẹ – Con Cái',
  BAN_BE_DONG_NGHIEP: 'Bạn Bè / Đồng Nghiệp',
};

export const MODE_TAB_META: Record<ExtendedHopBanMode, { label: string }> = {
  HON_NHAN: { label: 'Hợp Hôn & Gia Đạo' },
  HOP_TAC: { label: 'Hợp Tác Kinh Doanh' },
  CHA_ME_CON_CAI: { label: 'Cha mẹ – Con cái' },
  BAN_BE_DONG_NGHIEP: { label: 'Bạn bè – Đồng nghiệp' },
};

export function buildHopBanSummaryText(
  report: ExtendedHopBanReport,
  activeEval: ExtendedHopBanModeEvaluation,
  modeLabel: string,
): string {
  const lines: string[] = [
    `TÓM TẮT HỢP BÀN · ${modeLabel}`,
    `${report.personA.label} (${report.personA.lunarYearCanChiVi}) ↔ ${report.personB.label} (${report.personB.lunarYearCanChiVi}) · Năm ${report.targetYear}`,
    `Điểm tương hợp: ${activeEval.totalScore}/100 (${activeEval.ratingLabelVi} · ${activeEval.bondTypeLabelVi})`,
  ];

  if (activeEval.headlineVi) {
    lines.push(activeEval.headlineVi);
  }
  if (report.precision === 'INVARIANT_3_PILLAR') {
    lines.push(`Phạm vi: ${report.precisionNoticeVi || THREE_PILLAR_BANNER_DEFAULT}`);
  }

  const specialBaziNotes: string[] = [];
  for (const pil of activeEval.pillars) {
    for (const note of [...pil.highlightsVi, ...pil.cautionsVi]) {
      if (SPECIAL_BAZI_RESONANCE_RE.test(note) && !specialBaziNotes.includes(note)) {
        specialBaziNotes.push(note);
      }
    }
  }
  if (specialBaziNotes.length > 0) {
    lines.push('', 'Tương tác Bát Tự nổi bật:');
    for (const note of specialBaziNotes) {
      lines.push(`- ${note}`);
    }
  }

  const resonances: string[] = [];
  if (report.palaceSuperposition && report.precision !== 'INVARIANT_3_PILLAR') {
    resonances.push(
      `Chồng bàn Mệnh – Thân: ${report.palaceSuperposition.menhBranchRelationVi} (Mệnh ${report.personA.label} tại ${report.palaceSuperposition.aMenhInBPalace}; Mệnh ${report.personB.label} tại ${report.palaceSuperposition.bMenhInAPalace}).`,
    );
  }
  const sourceStrengths =
    activeEval.strengthsVi.length > 0
      ? activeEval.strengthsVi
      : activeEval.pillars.flatMap((p) => p.highlightsVi);
  for (const item of sourceStrengths) {
    if (resonances.length >= 4) break;
    if (!resonances.includes(item) && !specialBaziNotes.includes(item)) {
      resonances.push(item);
    }
  }
  if (resonances.length > 0) {
    lines.push('', 'Điểm cộng hưởng chính:');
    for (const item of resonances) {
      lines.push(`- ${item}`);
    }
  }

  const cautions = (
    activeEval.frictionPointsVi.length > 0
      ? activeEval.frictionPointsVi
      : activeEval.pillars.flatMap((p) => p.cautionsVi)
  )
    .filter((item) => !specialBaziNotes.includes(item))
    .slice(0, 3);
  if (cautions.length > 0) {
    lines.push('', 'Điểm cần lưu tâm:');
    for (const item of cautions) {
      lines.push(`- ${item}`);
    }
  }

  if (activeEval.actionableAdviceVi.length > 0) {
    lines.push('', 'Gợi ý đồng hành:');
    for (const adv of activeEval.actionableAdviceVi) {
      lines.push(`- ${adv}`);
    }
  }
  if (activeEval.bestTimingHintVi) {
    lines.push(`Thời điểm thuận lợi: ${activeEval.bestTimingHintVi}`);
  }

  return lines.join('\n');
}
