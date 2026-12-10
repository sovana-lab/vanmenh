import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import type {
  BaziChartIR,
  GengSihuaVariant,
  ZiweiDongHanIR,
  ZiweiLuuNienSihuaIR,
  ZiweiNguyetHanEntryIR,
  ZiweiThaiTueTuLinhIR,
} from 'sovana-kernel';
import type { ValidatedBirthInput } from './validation.js';
import { vanmenhWasm } from './wasmDispatch.js';

export const CANONICAL_INVARIANT_HOUR = 12;
export const CANONICAL_INVARIANT_MINUTE = 0;

export function isUnconfirmedHourMode(input: ValidatedBirthInput): boolean {
  return (
    input.lockedShichenBranch === null &&
    (input.hourCertaintyMode === 'UNKNOWN' || input.hourCertaintyMode === 'TIME_WINDOW')
  );
}

export function hasPlaceholderClockTime(input: ValidatedBirthInput): boolean {
  return input.hourCertaintyMode === 'UNKNOWN' || input.hourCertaintyMode === 'TIME_WINDOW';
}

export function canonicalizeBirthInputForInvariant(
  input: ValidatedBirthInput,
  forceCanonical = false,
): ValidatedBirthInput {
  if (!forceCanonical && !hasPlaceholderClockTime(input)) {
    return input;
  }
  return {
    ...input,
    hour: CANONICAL_INVARIANT_HOUR,
    minute: CANONICAL_INVARIANT_MINUTE,
  };
}

export function shouldEnforceInvariantOnly(params: {
  input: ValidatedBirthInput;
  reqRectStatus: string | null;
  resolvedRectStatus: string | null;
  lockedBranch: number | null;
}): boolean {
  const { input, reqRectStatus, resolvedRectStatus, lockedBranch } = params;
  const hasUnconfirmedHour =
    lockedBranch === null &&
    (input.hourCertaintyMode === 'UNKNOWN' || input.hourCertaintyMode === 'TIME_WINDOW');
  return (
    hasUnconfirmedHour ||
    reqRectStatus === 'INVARIANT_INTERSECTION' ||
    resolvedRectStatus === 'INVARIANT_INTERSECTION'
  );
}

export function projectInvariantThreePillarBazi(b: BaziChartIR): BaziChartIR {
  return vanmenhWasm<BaziChartIR>('invariant.projectBazi3', b);
}

export function maskTemporalForInvariant(
  temporal: NormalizedBirthTemporal,
  input: ValidatedBirthInput,
): NormalizedBirthTemporal {
  return vanmenhWasm<NormalizedBirthTemporal>('invariant.maskTemporal', {
    temporal,
    year: input.year,
    month: input.month,
    day: input.day,
  });
}

export function buildMaskedZiweiSheet(params: {
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  siloLabelVi: string;
  gengSihuaVariant: GengSihuaVariant;
  yinYangLabelVi: string;
  napAmVi: string;
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
}): {
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  siloLabelVi: string;
  gengSihuaVariant: GengSihuaVariant;
  isInvariantMasked: true;
  yinYangLabelVi: string;
  amDuongLyVi: string;
  menhCucRelationVi: string;
  cucNumber: number;
  cucNameVi: string;
  napAmVi: string;
  menhBranch: number;
  thanBranch: number;
  menhChu: string;
  thanChu: string;
  tuanBranches: [number, number];
  trietBranches: [number, number];
  palacesByBranch: never[];
  thaiTueTamHopTuLinh: ZiweiThaiTueTuLinhIR;
  luuNienSihua: ZiweiLuuNienSihuaIR[];
  nguyetHan: ZiweiNguyetHanEntryIR[];
  laiNhanCung: null;
  dongHan: ZiweiDongHanIR;
  daiHanSihua: null;
  daiHanCycles: never[];
  luuNguyetSihua: never[];
  structuredPatterns: never[];
  dinhTapReport: {
    targetYear: number;
    targetAge: number;
    allHits: never[];
    activeHits: never[];
  };
  luuNienSummary: {
    targetYear: number;
    yearCanChiVi: string;
    nominalAge: number;
    luuNienPalaceBranch: number;
    tieuHanPalaceBranch: number;
    activeDaiHanPalaceBranch: null;
  };
} {
  return vanmenhWasm('invariant.maskedZiweiSheet', params);
}
