import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Heart,
  HeartHandshake,
  Info,
  Layers,
  Printer,
  RefreshCw,
  ShieldAlert,
  Star,
  Users,
  X,
} from 'lucide-react';
import { ApiClientError, convertCalendar, fetchHopBan, toBirthInputPayload } from '../lib/apiClient';
import { copyTextWithFallback } from '../lib/clipboard';
import { BRANCHES_VI, getCivilMonthDays } from '../lib/constants';
import {
  hasExactClock,
  createBlankBirthProfile,
  type ActiveSiloMode,
  type BirthProfileState,
} from '../lib/urlState';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type {
  WebHopBanCrossPhiHoaFlight,
  WebHopBanMode,
  WebHopBanModeEvaluation,
  WebHopBanPersonSummary,
  WebHopBanPillarScore,
  WebHopBanReport,
} from '../types/viewModels';
import { LocationAutocomplete } from './LocationAutocomplete';
import { TermHelpPopover } from './ui/term-help-popover';

export type ExtendedHopBanMode = WebHopBanMode | 'BAN_BE_DONG_NGHIEP';
type HopBanHourMode = 'EXACT_CLOCK' | 'RECTIFIED_BRANCH' | 'UNKNOWN_3_PILLAR';
type HopBanPrecision = 'FULL_2_CHART' | 'INVARIANT_3_PILLAR';
type HopBanPhiHoaLayer = 'SINH_NIEN' | 'CUNG_MENH' | 'CUNG_CHUYEN_TRACH' | 'LAI_NHAN_CUNG';

interface ExtendedHopBanCrossPhiHoaFlight extends WebHopBanCrossPhiHoaFlight {
  sourceLayer?: HopBanPhiHoaLayer;
  sourcePalaceName?: string;
  isTuHoaCollision?: boolean;
  isSongKyCollision?: boolean;
  impactByMode?: Partial<Record<ExtendedHopBanMode, 'CAT' | 'TRUNG' | 'CANH_BAO'>>;
  noteByMode?: Partial<Record<ExtendedHopBanMode, string>>;
}

interface ExtendedHopBanPillarScore extends WebHopBanPillarScore {
  applicable?: boolean;
}

interface ExtendedHopBanModeEvaluation extends Omit<WebHopBanModeEvaluation, 'mode' | 'pillars'> {
  mode: ExtendedHopBanMode;
  pillars: ExtendedHopBanPillarScore[];
}

interface ExtendedHopBanPersonSummary extends WebHopBanPersonSummary {
  noBocMajorStars?: string[];
  huynhDeMajorStars?: string[];
  kyThanElementsVi?: string[];
  dungThanPriorityMode?: string;
  specialPattern?: string;
  hasConfirmedHour?: boolean;
  lockedShichenBranch?: number | null;
  baziThreePillarsVi?: string;
}

interface HopBanPalaceSuperposition {
  aMenhInBPalace: string;
  aThanInBPalace: string;
  bMenhInAPalace: string;
  bThanInAPalace: string;
  menhBranchRelationVi: string;
  notesVi: string[];
}

interface HopBanBacPhaiAnalysis {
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

interface CompactPersonForm {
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

interface ResolvedSolarCoords {
  year: number;
  month: number;
  day: number;
}

const THREE_PILLAR_BANNER_DEFAULT =
  'Đang đối chiếu Bát Tự 3 trụ do thiếu giờ sinh — bổ sung giờ sinh để mở thêm 12 cung Tử Vi & Phi Tứ Hóa';

const PHI_HOA_LAYER_LABELS: Record<HopBanPhiHoaLayer, string> = {
  SINH_NIEN: 'Sinh Niên',
  CUNG_MENH: 'Cung Mệnh',
  CUNG_CHUYEN_TRACH: 'Cung Chuyên Trách',
  LAI_NHAN_CUNG: 'Lai Nhân Cung',
};

const SPECIAL_BAZI_RESONANCE_RE = /Thiên Hợp Địa Hợp|Song Hợp Trụ|Tam Hình/i;
const BAZI_RESONANCE_DETAIL_RE = /Thiên Hợp Địa Hợp|Song Hợp Trụ|Tam Hình|Dụng Thần|Hỷ Thần|Nhật Chủ|Ngũ Hành/i;

const ALL_MODES: readonly ExtendedHopBanMode[] = [
  'HON_NHAN',
  'HOP_TAC',
  'CHA_ME_CON_CAI',
  'BAN_BE_DONG_NGHIEP',
];

const MODE_PRESET_LABELS: Record<ExtendedHopBanMode, string> = {
  HON_NHAN: 'Hôn Nhân / Vợ Chồng',
  HOP_TAC: 'Hợp Tác / Kinh Doanh',
  CHA_ME_CON_CAI: 'Cha Mẹ – Con Cái',
  BAN_BE_DONG_NGHIEP: 'Bạn Bè / Đồng Nghiệp',
};

const MODE_TAB_META: Record<ExtendedHopBanMode, { label: string }> = {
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

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function digitsOnly(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

function parseIntStrict(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function hasValidLockedBranch(branch: number | null | undefined): branch is number {
  return typeof branch === 'number' && Number.isInteger(branch) && branch >= 0 && branch <= 11;
}

function profileToForm(
  p: BirthProfileState,
  fallbackName: string,
  defaultGender: 'male' | 'female',
): CompactPersonForm {
  const hasRealDate = p.hasBirthDate !== false && p.year >= 1900 && p.year <= 2100;
  const hasLunarDate =
    hasRealDate &&
    p.inputCalendarType === 'lunar' &&
    p.lunarYear >= 1900 &&
    p.lunarYear <= 2100 &&
    p.lunarMonth >= 1 &&
    p.lunarMonth <= 12 &&
    p.lunarDay >= 1 &&
    p.lunarDay <= 30;
  const isRectified = hasRealDate && hasValidLockedBranch(p.lockedShichenBranch);
  const isUnknown =
    hasRealDate &&
    !isRectified &&
    (p.hourCertaintyMode === 'UNKNOWN' || p.hourCertaintyMode === 'TIME_WINDOW');
  const isClock =
    hasRealDate &&
    !isRectified &&
    !isUnknown &&
    hasExactClock(p) &&
    p.hourOrigin === 'entered';

  const hourMode: HopBanHourMode = isRectified
    ? 'RECTIFIED_BRANCH'
    : isUnknown
      ? 'UNKNOWN_3_PILLAR'
      : 'EXACT_CLOCK';

  return {
    source: p,
    hourMode,
    confirmed: isRectified || isUnknown || isClock,
    hadInvalidatedLock: false,
    fullName: p.fullName.trim() || fallbackName,
    gender: hasRealDate ? p.gender : defaultGender,
    calendarType: hasLunarDate ? 'lunar' : 'solar',
    isLeapMonth: hasLunarDate ? Boolean(p.lunarIsLeapMonth) : false,
    year: hasRealDate ? String(hasLunarDate ? p.lunarYear : p.year) : '',
    month: hasRealDate ? String(hasLunarDate ? p.lunarMonth : p.month) : '',
    day: hasRealDate ? String(hasLunarDate ? p.lunarDay : p.day) : '',
    hour: isClock ? String(p.hour) : '',
    minute: isClock ? String(p.minute) : '',
    birthLocation: p.birthLocation.trim(),
  };
}

function matchesSavedProfile(f: CompactPersonForm, sp: BirthProfileState, fallback: string): boolean {
  if (f.calendarType === 'lunar') {
    return (
      sp.inputCalendarType === 'lunar' &&
      f.fullName.trim() === (sp.fullName.trim() || fallback) &&
      f.year === String(sp.lunarYear) &&
      f.month === String(sp.lunarMonth) &&
      f.day === String(sp.lunarDay)
    );
  }
  return (
    f.fullName.trim() === (sp.fullName.trim() || fallback) &&
    f.year === String(sp.year) &&
    f.month === String(sp.month) &&
    f.day === String(sp.day)
  );
}

function emptyPartner(gender: BirthProfileState['gender']): CompactPersonForm {
  return profileToForm(createBlankBirthProfile(), '', gender === 'male' ? 'female' : 'male');
}

function applyDateOrIdentityEdit(
  form: CompactPersonForm,
  patch: Partial<CompactPersonForm>,
): CompactPersonForm {
  if (form.hourMode === 'RECTIFIED_BRANCH') {
    return {
      ...form,
      ...patch,
      hourMode: 'EXACT_CLOCK',
      confirmed: false,
      hadInvalidatedLock: true,
      hour: '',
      minute: '',
      source: {
        ...form.source,
        lockedShichenBranch: null,
        hospitalVerifiedHour: false,
        hourCertaintyMode: 'EXACT_TIME',
      },
    };
  }
  return { ...form, ...patch };
}

function clearRectifiedBranch(form: CompactPersonForm): CompactPersonForm {
  return {
    ...form,
    hourMode: 'EXACT_CLOCK',
    confirmed: false,
    hadInvalidatedLock: true,
    hour: '',
    minute: '',
    source: {
      ...form.source,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
      hourCertaintyMode: 'EXACT_TIME',
    },
  };
}

function toggleUnknownHour(form: CompactPersonForm, checked: boolean): CompactPersonForm {
  if (checked) {
    return {
      ...form,
      hourMode: 'UNKNOWN_3_PILLAR',
      confirmed: true,
      hadInvalidatedLock: false,
      hour: '',
      minute: '',
      source: {
        ...form.source,
        lockedShichenBranch: null,
        hospitalVerifiedHour: false,
        hourCertaintyMode: 'UNKNOWN',
      },
    };
  }
  return {
    ...form,
    hourMode: 'EXACT_CLOCK',
    confirmed: false,
    hadInvalidatedLock: false,
    hour: '',
    minute: '',
    source: {
      ...form.source,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
      hourCertaintyMode: 'EXACT_TIME',
    },
  };
}

function applyClockEdit(
  form: CompactPersonForm,
  field: 'hour' | 'minute',
  raw: string,
): CompactPersonForm {
  const clean = digitsOnly(raw, 2);
  const nextHour = field === 'hour' ? clean : form.hour;
  const nextMinute = field === 'minute' ? clean : form.minute;
  const hasBoth = nextHour.trim() !== '' && nextMinute.trim() !== '';
  return {
    ...form,
    hourMode: 'EXACT_CLOCK',
    hour: nextHour,
    minute: nextMinute,
    confirmed: hasBoth,
    hadInvalidatedLock: false,
    source: {
      ...form.source,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
      hourOrigin: 'entered',
      hourCertaintyMode: 'EXACT_TIME',
    },
  };
}

function validatePersonForm(label: string, form: CompactPersonForm): string | null {
  const year = parseIntStrict(form.year);
  const month = parseIntStrict(form.month);
  const day = parseIntStrict(form.day);

  if (form.calendarType === 'lunar') {
    if (year === null || year < 1900 || year > 2100) {
      return `${label}: Năm sinh Âm lịch hợp lệ phải từ 1900 đến 2100.`;
    }
    if (month === null || month < 1 || month > 12) {
      return `${label}: Tháng sinh Âm lịch hợp lệ phải từ 1 đến 12.`;
    }
    if (day === null || day < 1 || day > 30) {
      return `${label}: Ngày sinh Âm lịch hợp lệ phải từ 1 đến 30.`;
    }
  } else {
    if (year === null || year < 1900 || year > 2100) {
      return `${label}: Năm sinh Dương lịch hợp lệ phải từ 1900 đến 2100.`;
    }
    if (month === null || month < 1 || month > 12) {
      return `${label}: Tháng sinh Dương lịch hợp lệ phải từ 1 đến 12.`;
    }
    const maxDays = getCivilMonthDays(year, month);
    if (day === null || day < 1 || day > maxDays) {
      return `${label}: Ngày ${day ?? '?'}/${month}/${year} không hợp lệ (tháng ${month}/${year} có ${maxDays} ngày).`;
    }
  }

  if (form.hourMode === 'UNKNOWN_3_PILLAR') {
    return null;
  }

  if (form.hourMode === 'RECTIFIED_BRANCH') {
    if (!form.confirmed || !hasValidLockedBranch(form.source.lockedShichenBranch)) {
      return `${label}: Khung giờ đã khảo chưa được xác nhận. Hãy nhập giờ và phút hoặc chọn Chưa rõ giờ.`;
    }
    return null;
  }

  if (!form.confirmed) {
    return `${label}: Hãy xác nhận giờ sinh đã lưu trước khi so sánh.`;
  }

  const hour = parseIntStrict(form.hour);
  const minute = parseIntStrict(form.minute);
  if (hour === null || minute === null) {
    return `${label}: Hãy nhập giờ và phút. Nếu chưa rõ, hãy chọn Chưa rõ giờ sinh.`;
  }
  if (hour < 0 || hour > 23) {
    return `${label}: Giờ sinh hợp lệ phải từ 0 đến 23.`;
  }
  if (minute < 0 || minute > 59) {
    return `${label}: Phút sinh hợp lệ phải từ 0 đến 59.`;
  }
  return null;
}

function formToProfile(
  form: CompactPersonForm,
  activeSilo: ActiveSiloMode,
  targetYear: number,
  solarCoords?: ResolvedSolarCoords,
): BirthProfileState {
  const solarYear = solarCoords?.year ?? Number(form.year);
  const solarMonth = solarCoords?.month ?? Number(form.month);
  const solarDay = solarCoords?.day ?? Number(form.day);

  const baseDateFields =
    form.calendarType === 'lunar'
      ? {
          inputCalendarType: 'lunar' as const,
          year: solarYear,
          month: solarMonth,
          day: solarDay,
          lunarYear: Number(form.year),
          lunarMonth: Number(form.month),
          lunarDay: Number(form.day),
          lunarIsLeapMonth: form.isLeapMonth,
        }
      : {
          inputCalendarType: 'solar' as const,
          year: solarYear,
          month: solarMonth,
          day: solarDay,
        };

  if (form.hourMode === 'UNKNOWN_3_PILLAR') {
    return {
      ...form.source,
      ...baseDateFields,
      fullName: form.fullName.trim(),
      gender: form.gender,
      hour: 12,
      minute: 0,
      birthLocation: form.birthLocation.trim(),
      activeSilo,
      targetYear,
      hasBirthDate: true,
      hasBirthTime: false,
      hourCertaintyMode: 'UNKNOWN',
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
    };
  }

  if (form.hourMode === 'RECTIFIED_BRANCH' && hasValidLockedBranch(form.source.lockedShichenBranch)) {
    const safeRectifiedCertainty =
      form.source.hourCertaintyMode === 'TIME_WINDOW' ? 'TIME_WINDOW' : 'UNKNOWN';
    const canonicalBranchHour = (form.source.lockedShichenBranch * 2) % 24;
    return {
      ...form.source,
      ...baseDateFields,
      fullName: form.fullName.trim(),
      gender: form.gender,
      // ponytail: sanitize rectified-branch payloads to canonical branch midpoint hour with minute=0 and non-EXACT_TIME certainty so unverified exact minutes never leak
      hour: canonicalBranchHour,
      minute: 0,
      birthLocation: form.birthLocation.trim(),
      activeSilo,
      targetYear,
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: safeRectifiedCertainty,
      lockedShichenBranch: form.source.lockedShichenBranch,
      hospitalVerifiedHour: false,
    };
  }

  return {
    ...form.source,
    ...baseDateFields,
    fullName: form.fullName.trim(),
    gender: form.gender,
    hour: Number(form.hour),
    minute: Number(form.minute),
    birthLocation: form.birthLocation.trim(),
    activeSilo,
    targetYear,
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME',
    lockedShichenBranch: null,
    hospitalVerifiedHour: false,
  };
}

function HopBanLocationField({
  inputId,
  value,
  onChange,
}: {
  inputId: string;
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const root = wrapRef.current;
    if (!root) return;
    const input = root.querySelector<HTMLInputElement>('input[role="combobox"]');
    const label = root.querySelector<HTMLLabelElement>('label');
    if (input) input.id = inputId;
    if (label) label.setAttribute('for', inputId);
  }, [inputId]);

  return (
    <div ref={wrapRef} className="min-w-0">
      <LocationAutocomplete
        label="Nơi sinh"
        placeholder="Tỉnh/thành hoặc quận/huyện..."
        value={value}
        allowEmpty={true}
        onChange={(next) => {
          if (next !== value) {
            onChange(next);
          }
        }}
      />
    </div>
  );
}

function renderModeIcon(mode: ExtendedHopBanMode) {
  switch (mode) {
    case 'HON_NHAN':
      return <Heart size={15} strokeWidth={1.5} aria-hidden="true" />;
    case 'HOP_TAC':
      return <Briefcase size={15} strokeWidth={1.5} aria-hidden="true" />;
    case 'BAN_BE_DONG_NGHIEP':
      return <HeartHandshake size={15} strokeWidth={1.5} aria-hidden="true" />;
    default:
      return <Users size={15} strokeWidth={1.5} aria-hidden="true" />;
  }
}

function ScoreRing({ score }: { score: number }) {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 75
      ? 'var(--elem-moc)'
      : clamped >= 55
        ? 'var(--astral-gold)'
        : 'var(--vermilion-anchor)';

  return (
    <div
      data-testid="hopban-score-ring"
      className="relative inline-flex h-[84px] w-[84px] shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 84 84" className="h-[84px] w-[84px] -rotate-90" aria-hidden="true">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="var(--border-fine)"
          strokeWidth="6"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="mono"
          style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--vermilion-ink)', lineHeight: 1 }}
        >
          {clamped}
        </span>
        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', marginTop: '0.1rem' }}>
          /100
        </span>
      </div>
    </div>
  );
}

export function HopBanWorkspace({
  currentProfile,
  savedProfiles = [],
  initialPartnerProfile = null,
  inline = true,
  isActive = true,
  registerAbortPending,
  onClose,
}: HopBanWorkspaceProps) {
  const [personA, setPersonA] = useState<CompactPersonForm>(() =>
    profileToForm(currentProfile, 'Người thứ nhất (A)', currentProfile.gender),
  );
  const [personB, setPersonB] = useState<CompactPersonForm>(() =>
    initialPartnerProfile
      ? profileToForm(initialPartnerProfile, 'Người thứ hai (B)', initialPartnerProfile.gender)
      : emptyPartner(currentProfile.gender),
  );
  const [modeTab, setModeTab] = useState<ExtendedHopBanMode>('HON_NHAN');
  const [silo, setSilo] = useState<ActiveSiloMode>(currentProfile.activeSilo ?? 'nam-phai');
  const [targetYearDraft, setTargetYearDraft] = useState<string>(
    String(currentProfile.targetYear || new Date().getFullYear()),
  );
  const [report, setReport] = useState<ExtendedHopBanReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [alertScrollSeq, setAlertScrollSeq] = useState(0);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    if (!errorMsg || alertScrollSeq === 0) return;
    alertRef.current?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [errorMsg, alertScrollSeq]);

  useEffect(() => {
    if (!report) return;
    reportRef.current?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [report]);

  useEffect(() => {
    setCopiedSummary(false);
  }, [modeTab]);

  useEffect(() => {
    isMountedRef.current = true;
    registerAbortPending?.(() => {
      seqRef.current++;
      abortRef.current?.abort();
      abortRef.current = null;
      if (isMountedRef.current) {
        setLoading(false);
      }
    });
    return () => {
      registerAbortPending?.(null);
      isMountedRef.current = false;
      seqRef.current++;
      abortRef.current?.abort();
      abortRef.current = null;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [registerAbortPending]);

  useEffect(() => {
    seqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    if (!isActive) return;
    setReport(null);
    setErrorMsg(null);
    setErrorRetryable(false);
    setCopiedSummary(false);
    setSilo(currentProfile.activeSilo ?? 'nam-phai');
    setTargetYearDraft(String(currentProfile.targetYear || new Date().getFullYear()));
    setPersonA(profileToForm(currentProfile, 'Người thứ nhất (A)', currentProfile.gender));
    setPersonB(
      initialPartnerProfile
        ? profileToForm(initialPartnerProfile, 'Người thứ hai (B)', initialPartnerProfile.gender)
        : emptyPartner(currentProfile.gender),
    );
  }, [isActive, currentProfile, initialPartnerProfile]);

  function invalidatePendingReport() {
    seqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setReport(null);
    setErrorMsg(null);
    setErrorRetryable(false);
    setCopiedSummary(false);
    setLoading(false);
  }

  async function handleCopySummary() {
    if (!report || !activeEval) return;
    const summaryText = buildHopBanSummaryText(report, activeEval, MODE_TAB_META[modeTab].label);
    const ok = await copyTextWithFallback(summaryText);
    if (!ok || !isMountedRef.current) return;
    setCopiedSummary(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedSummary(false);
      }
    }, 2200);
  }

  function handlePrintSummary() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  function handleSwapAB() {
    invalidatePendingReport();
    const translateDefaultLabel = (name: string, fromDefault: string, toDefault: string) =>
      name.trim() === fromDefault ? toDefault : name;
    const nextA: CompactPersonForm = {
      ...personB,
      fullName: translateDefaultLabel(personB.fullName, 'Người thứ hai (B)', 'Người thứ nhất (A)'),
    };
    const nextB: CompactPersonForm = {
      ...personA,
      fullName: translateDefaultLabel(personA.fullName, 'Người thứ nhất (A)', 'Người thứ hai (B)'),
    };
    setPersonA(nextA);
    setPersonB(nextB);
  }

  async function resolvePersonSolar(
    form: CompactPersonForm,
    signal: AbortSignal,
  ): Promise<ResolvedSolarCoords | undefined> {
    if (form.calendarType !== 'lunar') return undefined;
    const res = await convertCalendar(
      {
        mode: 'lunar-to-solar',
        year: Number(form.year),
        month: Number(form.month),
        day: Number(form.day),
        isLeapMonth: form.isLeapMonth,
        calendarMode: form.source.calendarMode || 'VN_HISTORICAL',
        leapMonthPolicy: form.source.leapMonthPolicy || 'keep',
        location: form.birthLocation.trim() || 'Hà Nội',
      },
      signal,
    );
    return {
      year: res.solar.year,
      month: res.solar.month,
      day: res.solar.day,
    };
  }

  async function handleRunHopBan() {
    const showValidationError = (message: string) => {
      setErrorRetryable(false);
      setErrorMsg(message);
      setAlertScrollSeq((n) => n + 1);
    };
    const errA = validatePersonForm('Người thứ nhất (A)', personA);
    if (errA) {
      showValidationError(errA);
      return;
    }
    const errB = validatePersonForm('Người thứ hai (B)', personB);
    if (errB) {
      showValidationError(errB);
      return;
    }
    const parsedTargetYear = parseIntStrict(targetYearDraft);
    if (parsedTargetYear === null || parsedTargetYear < 1950 || parsedTargetYear > 2080) {
      showValidationError('Năm xem hạn hợp lệ phải nằm trong khoảng 1950–2080.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;

    setLoading(true);
    setErrorMsg(null);
    setErrorRetryable(false);
    try {
      let solarA: ResolvedSolarCoords | undefined;
      let solarB: ResolvedSolarCoords | undefined;
      if (personA.calendarType === 'lunar' || personB.calendarType === 'lunar') {
        [solarA, solarB] = await Promise.all([
          resolvePersonSolar(personA, controller.signal),
          resolvePersonSolar(personB, controller.signal),
        ]);
        if (seq !== seqRef.current || controller.signal.aborted) return;
      }

      const pA = toBirthInputPayload(formToProfile(personA, silo, parsedTargetYear, solarA));
      const pB = toBirthInputPayload(formToProfile(personB, silo, parsedTargetYear, solarB));
      const res = (await fetchHopBan(
        {
          personA: pA,
          personB: pB,
          activeSilo: silo,
          targetYear: parsedTargetYear,
          mode: modeTab as WebHopBanMode,
        },
        controller.signal,
      )) as ExtendedHopBanReport;
      if (seq !== seqRef.current || controller.signal.aborted) return;
      if (modeTab === 'BAN_BE_DONG_NGHIEP' && !res.banBeDongNghiep) {
        setModeTab('HON_NHAN');
      }
      setReport(res);
    } catch (err: unknown) {
      if (
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (seq !== seqRef.current) return;
      const isBadRequest = err instanceof ApiClientError && err.status === 400;
      setErrorRetryable(!isBadRequest);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể tính toán Hợp bàn, vui lòng kiểm tra lại ngày tháng sinh.',
      );
      setAlertScrollSeq((n) => n + 1);
    } finally {
      if (seq === seqRef.current) {
        setLoading(false);
      }
    }
  }

  function renderPersonInputs(
    tag: 'A' | 'B',
    title: string,
    form: CompactPersonForm,
    update: (next: CompactPersonForm) => void,
  ) {
    function onChange(next: CompactPersonForm) {
      invalidatePendingReport();
      update(next);
    }
    const idPrefix = `hopban-${tag.toLowerCase()}`;
    const fallbackName = tag === 'A' ? 'Người thứ nhất (A)' : 'Người thứ hai (B)';
    const matchedProfile =
      savedProfiles.find(
        (sp) => sp.id === form.source.id && matchesSavedProfile(form, sp, fallbackName),
      ) ?? savedProfiles.find((sp) => matchesSavedProfile(form, sp, fallbackName));
    const selectedProfileId = matchedProfile?.id ?? '';
    const isLunar = form.calendarType === 'lunar';
    const showUnconfirmedNotice =
      !form.confirmed &&
      form.hourMode === 'EXACT_CLOCK' &&
      form.source.hasBirthDate !== false &&
      (hasExactClock(form.source) ||
        form.source.lockedShichenBranch !== null ||
        form.hadInvalidatedLock);

    return (
      <div
        data-testid={`hopban-person-card-${tag.toLowerCase()}`}
        className="min-w-0"
        style={{
          padding: '0.95rem',
          background: 'var(--bg-recessed)',
          border: '1px solid var(--border-fine)',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
        }}
      >
        <div
          className="min-w-0"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            flexWrap: 'wrap',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold"
              style={{
                background: tag === 'A' ? 'var(--vermilion-soft)' : 'var(--bg-surface)',
                color: tag === 'A' ? 'var(--vermilion-ink)' : 'var(--astral-gold-ink)',
                border: `1px solid ${tag === 'A' ? 'var(--vermilion-border)' : 'var(--astral-gold-border)'}`,
              }}
            >
              {tag}
            </span>
            <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>{title}</strong>
          </div>
          {savedProfiles.length > 0 && (
            <select
              aria-label={`Chọn nhanh hồ sơ đã lưu cho ${title}`}
              className="vm-select h-[44px] w-full sm:w-auto max-w-full min-w-0"
              style={{ minHeight: '44px', height: '44px', padding: '0.25rem 0.5rem' }}
              value={selectedProfileId}
              onChange={(e) => {
                const chosen = savedProfiles.find((sp) => sp.id === e.target.value);
                if (chosen) {
                  setErrorMsg(null);
                  setErrorRetryable(false);
                  onChange(profileToForm(chosen, fallbackName, chosen.gender));
                }
              }}
            >
              <option value="">Chọn từ hồ sơ đã lưu...</option>
              {savedProfiles.map((sp, idx) => (
                <option key={`${sp.id}-${idx}`} value={sp.id}>
                  {sp.fullName.trim() || 'Hồ sơ'} ({sp.day}/{sp.month}/{sp.year})
                </option>
              ))}
            </select>
          )}
        </div>

        {tag === 'B' && savedProfiles.length > 0 && (
          <div
            data-testid="hopban-quick-profiles"
            className="min-w-0"
            style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
              Chọn nhanh hồ sơ đã lưu
            </span>
            <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto pb-1 max-w-full min-w-0">
              {savedProfiles.map((sp, idx) => {
                const isSelected = selectedProfileId === sp.id;
                return (
                  <button
                    key={`${sp.id}-${idx}`}
                    type="button"
                    data-testid={`hopban-quick-chip-${sp.id}`}
                    aria-pressed={isSelected}
                    className={`vm-btn vm-btn-sm shrink-0 whitespace-nowrap max-w-full ${isSelected ? 'vm-btn-primary' : ''}`}
                    style={{ minHeight: '44px', fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
                    onClick={() => {
                      setErrorMsg(null);
                      setErrorRetryable(false);
                      onChange(profileToForm(sp, fallbackName, sp.gender));
                    }}
                  >
                    <span>
                      {sp.fullName.trim() || 'Hồ sơ'} ({sp.day}/{sp.month}/{sp.year})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-name`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              Họ tên / Danh xưng
            </label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              className="vm-input min-w-0 w-full"
              style={{ minHeight: '44px' }}
              value={form.fullName}
              onChange={(e) => onChange({ ...form, fullName: e.target.value })}
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-gender`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              Giới tính
            </label>
            <select
              id={`${idPrefix}-gender`}
              className="vm-select h-[44px] w-full min-w-0"
              style={{ minHeight: '44px', height: '44px' }}
              value={form.gender}
              onChange={(e) =>
                onChange(
                  applyDateOrIdentityEdit(form, {
                    gender: e.target.value === 'female' ? 'female' : 'male',
                  }),
                )
              }
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </div>
        </div>

        {/* Calendar Type Toggle + Leap Month */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div
            role="group"
            aria-label={`Loại lịch sinh cho ${title}`}
            className="inline-flex rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] p-0.5 max-w-full"
          >
            <button
              type="button"
              data-testid={`${idPrefix}-cal-solar`}
              aria-pressed={!isLunar}
              className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${!isLunar ? 'vm-btn-primary' : ''}`}
              style={{ minHeight: '44px', border: 'none', padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
              onClick={() => {
                if (isLunar) {
                  onChange(applyDateOrIdentityEdit(form, { calendarType: 'solar', isLeapMonth: false }));
                }
              }}
            >
              Dương lịch
            </button>
            <button
              type="button"
              data-testid={`${idPrefix}-cal-lunar`}
              aria-pressed={isLunar}
              className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${isLunar ? 'vm-btn-primary' : ''}`}
              style={{ minHeight: '44px', border: 'none', padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
              onClick={() => {
                if (!isLunar) {
                  onChange(applyDateOrIdentityEdit(form, { calendarType: 'lunar' }));
                }
              }}
            >
              Âm lịch
            </button>
          </div>

          {isLunar && (
            <label
              htmlFor={`${idPrefix}-leap`}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 text-xs font-semibold cursor-pointer"
              style={{ color: 'var(--ink-deep)' }}
            >
              <input
                id={`${idPrefix}-leap`}
                data-testid={`${idPrefix}-leap`}
                type="checkbox"
                checked={form.isLeapMonth}
                style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)' }}
                onChange={(e) =>
                  onChange(applyDateOrIdentityEdit(form, { isLeapMonth: e.target.checked }))
                }
              />
              <span>Tháng nhuận</span>
            </label>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-day`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              {isLunar ? 'Ngày ÂL' : 'Ngày DL'}
            </label>
            <input
              id={`${idPrefix}-day`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={isLunar ? '1–30' : '1–31'}
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              value={form.day}
              onChange={(e) =>
                onChange(applyDateOrIdentityEdit(form, { day: digitsOnly(e.target.value, 2) }))
              }
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-month`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              {isLunar ? 'Tháng ÂL' : 'Tháng DL'}
            </label>
            <input
              id={`${idPrefix}-month`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="1–12"
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              value={form.month}
              onChange={(e) =>
                onChange(applyDateOrIdentityEdit(form, { month: digitsOnly(e.target.value, 2) }))
              }
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-year`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              {isLunar ? 'Năm ÂL' : 'Năm DL'}
            </label>
            <input
              id={`${idPrefix}-year`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="1995"
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              value={form.year}
              onChange={(e) =>
                onChange(applyDateOrIdentityEdit(form, { year: digitsOnly(e.target.value, 4) }))
              }
            />
          </div>
        </div>

        {/* Hour Status: RECTIFIED_BRANCH badge | Unconfirmed notice | UNKNOWN_3_PILLAR toggle */}
        {form.hourMode === 'RECTIFIED_BRANCH' && hasValidLockedBranch(form.source.lockedShichenBranch) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm min-w-0">
            <span
              data-testid={`${idPrefix}-rectified-badge`}
              className="vm-badge vm-badge-consensus"
            >
              Đã khảo giờ: Giờ {BRANCHES_VI[form.source.lockedShichenBranch]}
            </span>
            <button
              type="button"
              className="vm-btn vm-btn-sm min-h-[44px]"
              style={{ minHeight: '44px' }}
              onClick={() => onChange(clearRectifiedBranch(form))}
            >
              Nhập giờ khác
            </button>
          </div>
        )}

        {showUnconfirmedNotice && (
          <p className="text-sm m-0" style={{ color: 'var(--vermilion-ink)' }}>
            Giờ cũ hoặc ước tính chưa được xác nhận. Hãy nhập lại giờ và phút hoặc chọn Chưa rõ giờ sinh.
          </p>
        )}

        <label
          htmlFor={`${idPrefix}-unknown-hour`}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 text-xs font-semibold cursor-pointer min-w-0"
          style={{ color: 'var(--ink-deep)' }}
        >
          <input
            id={`${idPrefix}-unknown-hour`}
            data-testid={`${idPrefix}-unknown-hour`}
            type="checkbox"
            checked={form.hourMode === 'UNKNOWN_3_PILLAR'}
            style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)', flexShrink: 0 }}
            onChange={(e) => onChange(toggleUnknownHour(form, e.target.checked))}
          />
          <span>Chưa rõ giờ sinh (Đối chiếu Bát Tự 3 trụ)</span>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-hour`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              Giờ (0-23)
            </label>
            <input
              id={`${idPrefix}-hour`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={form.hourMode === 'UNKNOWN_3_PILLAR' ? '—' : '0–23'}
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              disabled={form.hourMode !== 'EXACT_CLOCK'}
              value={form.hourMode === 'EXACT_CLOCK' ? form.hour : ''}
              onChange={(e) => onChange(applyClockEdit(form, 'hour', e.target.value))}
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-minute`}
              style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
            >
              Phút
            </label>
            <input
              id={`${idPrefix}-minute`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={form.hourMode === 'UNKNOWN_3_PILLAR' ? '—' : '0–59'}
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              disabled={form.hourMode !== 'EXACT_CLOCK'}
              value={form.hourMode === 'EXACT_CLOCK' ? form.minute : ''}
              onChange={(e) => onChange(applyClockEdit(form, 'minute', e.target.value))}
            />
          </div>
        </div>

        <HopBanLocationField
          inputId={`${idPrefix}-loc`}
          value={form.birthLocation}
          onChange={(nextLoc) => onChange({ ...form, birthLocation: nextLoc })}
        />
      </div>
    );
  }

  const isAnyUnknown =
    personA.hourMode === 'UNKNOWN_3_PILLAR' || personB.hourMode === 'UNKNOWN_3_PILLAR';

  const availableModes: readonly ExtendedHopBanMode[] = report?.banBeDongNghiep
    ? ALL_MODES
    : ['HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI'];

  const activeEval: ExtendedHopBanModeEvaluation | null = report
    ? modeTab === 'HON_NHAN'
      ? report.honNhan
      : modeTab === 'CHA_ME_CON_CAI'
        ? report.chaMeConCai
        : modeTab === 'BAN_BE_DONG_NGHIEP' && report.banBeDongNghiep
          ? report.banBeDongNghiep
          : report.hopTac
    : null;

  const isThreePillarReport = report?.precision === 'INVARIANT_3_PILLAR';
  const rawFlights = report
    ? (report.layeredPhiHoaFlights?.[modeTab] ?? report.crossPhiHoaFlights ?? [])
    : [];
  const showPhiHoa = Boolean(report && !isThreePillarReport && rawFlights.length > 0);
  const flightsAToB = rawFlights.filter((fl) => fl.direction === 'A_TO_B');
  const flightsBToA = rawFlights.filter((fl) => fl.direction === 'B_TO_A');

  const baziResonanceHighlights: Array<{ kind: 'cat' | 'caution'; text: string }> = [];
  if (report && activeEval) {
    const seen = new Set<string>();
    for (const pil of activeEval.pillars) {
      for (const h of pil.highlightsVi) {
        if (BAZI_RESONANCE_DETAIL_RE.test(h) && !seen.has(h)) {
          seen.add(h);
          baziResonanceHighlights.push({ kind: 'cat', text: h });
        }
      }
      for (const c of pil.cautionsVi) {
        if (BAZI_RESONANCE_DETAIL_RE.test(c) && !seen.has(c)) {
          seen.add(c);
          baziResonanceHighlights.push({ kind: 'caution', text: c });
        }
      }
    }
  }

  const content = (
    <>
      {/* Editorial Header */}
      {inline ? (
        <header className="min-w-0 flex flex-col gap-1.5 border-b border-[var(--border-fine)] pb-3.5">
          <div className="flex items-center gap-2">
            <HeartHandshake
              size={15}
              strokeWidth={1.6}
              aria-hidden="true"
              style={{ color: 'var(--vermilion-ink)', flexShrink: 0 }}
            />
            <p className="vm-kicker-label m-0">
              HỢP BÀN 2 LÁ SỐ · TỬ VI × BÁT TỰ × PHI TỨ HÓA
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <h1 id="hopban-workspace-title" className="vm-expert-h2 m-0 min-w-0 break-words">
              Đối Chiếu Độ Hòa Hợp 2 Lá Số
            </h1>
            <TermHelpPopover term="Hợp Bàn 2 Lá Số">
              Đối chiếu song song 2 lá số Tử Vi &amp; Bát Tự để thấy điểm tương trợ và điểm dễ lệch nhịp giữa hai người, kèm gợi ý cách dung hòa.
            </TermHelpPopover>
          </div>
          <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Soi chiếu 5 trụ cột tất định: cốt cách Mệnh – Phúc, cung chuyên trách, Phi Tứ Hóa 4 tầng, Dụng Thần Bát Tự và nhịp Đại Hạn — chạy hoàn toàn riêng tư trên trình duyệt.
          </p>
        </header>
      ) : (
        <div className="vm-card-header flex-wrap gap-2" style={{ marginBottom: 0 }}>
          <div className="min-w-0">
            <span className="vm-section-index">SONG BÀN ĐỐI CHIẾU TẤT ĐỊNH · TỬ VI × PHI HÓA × BÁT TỰ</span>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0" style={{ marginTop: '0.2rem' }}>
              <h2 id="hopban-modal-title" className="vm-section-title min-w-0 break-words" style={{ margin: 0 }}>
                Hợp Bàn Đôi Bên — 4 Chế Độ Đối Chiếu
              </h2>
              <TermHelpPopover term="Hợp Bàn Đôi Bên" contentClassName="z-[120]">
                Đối chiếu song song 2 lá số Tử Vi &amp; Bát Tự để thấy điểm tương trợ và điểm dễ lệch nhịp giữa hai người, kèm gợi ý cách dung hòa.
              </TermHelpPopover>
            </div>
            <p className="vm-subtitle break-words">
              Đối chiếu 5 trụ cột toán học cho Hôn nhân, Đối tác làm ăn, Cha mẹ – Con cái và Bạn bè – Đồng nghiệp: cốt cách Mệnh – Phúc, cung chuyên trách, Phi Hóa đa tầng, Dụng Thần Bát Tự và nhịp Đại Hạn.
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              className="vm-btn vm-btn-sm shrink-0"
              style={{ minWidth: '44px', minHeight: '44px' }}
              aria-label="Đóng cửa sổ Hợp bàn 2 lá số"
              onClick={onClose}
            >
              <X size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Đóng</span>
            </button>
          )}
        </div>
      )}

      {/* 4-Mode Relationship Lens Bar (Pre-Compute Selection) */}
      {!report && (
        <div
          data-testid="hopban-relationship-modes"
          role="group"
          aria-label="Chọn loại quan hệ đối chiếu"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 min-w-0"
        >
          {ALL_MODES.map((modeKey) => {
            const isSelected = modeTab === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                data-testid={`hopban-mode-preset-${modeKey}`}
                aria-pressed={isSelected}
                onClick={() => setModeTab(modeKey)}
                className={`vm-btn vm-btn-sm min-h-[44px] justify-start text-left whitespace-normal ${
                  isSelected ? 'vm-btn-primary' : ''
                }`}
                style={{ minHeight: '44px' }}
              >
                {renderModeIcon(modeKey)}
                <span>{MODE_PRESET_LABELS[modeKey]}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Dual Input Grid */}
      <div
        className={
          inline
            ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0'
            : 'min-w-0 grid gap-3.5'
        }
        style={
          inline
            ? undefined
            : { gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))' }
        }
      >
        {renderPersonInputs('A', 'Lá số Người thứ nhất (A)', personA, setPersonA)}
        {renderPersonInputs('B', 'Lá số Người thứ hai (B)', personB, setPersonB)}
      </div>

      {isAnyUnknown && (
        <div
          data-testid="hopban-3pillar-banner"
          role="status"
          className="vm-callout min-w-0 flex items-start gap-2 text-sm"
          style={{ color: 'var(--ink-deep)' }}
        >
          <Info size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {isThreePillarReport && report?.precisionNoticeVi
              ? report.precisionNoticeVi
              : THREE_PILLAR_BANNER_DEFAULT}
          </span>
        </div>
      )}

      {/* Action & Options Bar */}
      <div
        className="min-w-0"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border-fine)',
        }}
      >
        <div className="min-w-0 max-w-full" style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <label htmlFor="hopban-silo" className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
            Trường phái:
          </label>
          <select
            id="hopban-silo"
            className="vm-select h-[44px] max-w-full min-w-0"
            style={{ width: 'auto', minHeight: '44px', height: '44px' }}
            value={silo}
            onChange={(e) => {
              const val = e.target.value;
              const nextSilo: ActiveSiloMode =
                val === 'toan-thu' || val === 'bac-phai-phi-tinh' ? val : 'nam-phai';
              invalidatePendingReport();
              setSilo(nextSilo);
            }}
          >
            <option value="nam-phai">Tử Vi Nam Phái (VN)</option>
            <option value="toan-thu">Đẩu Số Toàn Thư</option>
            <option value="bac-phai-phi-tinh">Bắc Phái Phi Tinh</option>
          </select>

          <label htmlFor="hopban-year" className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
            Năm xem hạn:
          </label>
          <input
            id="hopban-year"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder={String(new Date().getFullYear())}
            className="vm-input mono"
            style={{ width: '96px', minHeight: '44px' }}
            value={targetYearDraft}
            onChange={(e) => {
              invalidatePendingReport();
              setTargetYearDraft(digitsOnly(e.target.value, 4));
            }}
          />

          <button
            type="button"
            data-testid="hopban-swap-ab-btn"
            className="vm-btn vm-btn-sm min-h-[44px]"
            style={{ minHeight: '44px' }}
            onClick={handleSwapAB}
          >
            <ArrowLeftRight size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Đổi chiều A ↔ B</span>
          </button>
        </div>

        <button
          type="button"
          data-testid="run-hopban-btn"
          className="vm-btn vm-btn-primary w-full sm:w-auto"
          style={{ minHeight: '44px' }}
          aria-busy={loading}
          onClick={() => void handleRunHopBan()}
        >
          <HeartHandshake size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>{loading ? 'Đang lập 2 lá số & đối chiếu...' : 'Đối chiếu Hợp bàn 2 lá số'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          ref={alertRef}
          className="vm-callout min-w-0 flex flex-wrap items-center justify-between gap-2"
          role="alert"
          style={{ color: 'var(--vermilion-ink)' }}
        >
          <span className="min-w-0 flex-1">{errorMsg}</span>
          {errorRetryable && (
            <button
              type="button"
              data-testid="hopban-retry-btn"
              className="vm-btn vm-btn-sm min-h-[44px] shrink-0"
              style={{ minHeight: '44px' }}
              onClick={() => void handleRunHopBan()}
            >
              <RefreshCw size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          )}
        </div>
      )}

      {!report && !loading && (
        <div data-testid="hopban-precompute-cue" className="vm-callout min-w-0 flex flex-col gap-1.5">
          <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
            Sẵn sàng đối chiếu song bàn ({MODE_PRESET_LABELS[modeTab]})
          </strong>
          <p style={{ margin: 0 }}>
            Nhấn &ldquo;Đối chiếu Hợp bàn 2 lá số&rdquo; để so sánh đồng thời 4 chế độ (Hôn nhân &amp; Gia đạo, Hợp tác kinh doanh, Cha mẹ – Con cái, Bạn bè – Đồng nghiệp) qua 5 trụ cột: Mệnh–Phúc, cung chuyên trách, Phi Hóa đa tầng, Dụng Thần Bát Tự và nhịp Đại Hạn.
          </p>
          <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            Nếu một trong hai người chưa rõ giờ sinh, có thể tích &ldquo;Chưa rõ giờ sinh (Đối chiếu Bát Tự 3 trụ)&rdquo; để đối chiếu Bát Tự ngay.
          </p>
        </div>
      )}

      {loading && !report && (
        <div data-testid="hopban-loading-cue" className="vm-callout min-w-0" aria-live="polite">
          Đang an song bàn Tử Vi, đối chiếu Phi Hóa đa tầng và Dụng Thần Bát Tự cho hai người...
        </div>
      )}

      {/* Results View */}
      {report && activeEval && (
        <div
          ref={reportRef}
          data-testid="hopban-report-view"
          className="min-w-0"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.1rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-strong)',
          }}
        >
          {isThreePillarReport && (
            <div
              data-testid={isAnyUnknown ? 'hopban-precision-notice' : 'hopban-3pillar-banner'}
              className="vm-callout min-w-0 flex items-start gap-2 text-sm"
              style={{ color: 'var(--ink-deep)' }}
            >
              <Info size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{report.precisionNoticeVi || THREE_PILLAR_BANNER_DEFAULT}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="min-w-0" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div
              role="tablist"
              aria-label="Chọn góc nhìn Hợp bàn"
              className="min-w-0 max-w-full"
              style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap', maxWidth: '100%' }}
            >
              {availableModes.map((modeKey, idx) => {
                const modeEval =
                  modeKey === 'HON_NHAN'
                    ? report.honNhan
                    : modeKey === 'HOP_TAC'
                      ? report.hopTac
                      : modeKey === 'CHA_ME_CON_CAI'
                        ? report.chaMeConCai
                        : report.banBeDongNghiep!;
                const isSelected = modeTab === modeKey;
                return (
                  <button
                    key={modeKey}
                    id={`hopban-tab-${modeKey}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls="hopban-mode-tabpanel"
                    tabIndex={isSelected ? 0 : -1}
                    className={`vm-btn vm-btn-sm max-w-full whitespace-normal text-left ${isSelected ? 'vm-btn-primary' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={() => setModeTab(modeKey)}
                    onKeyDown={(e) =>
                      handleRovingTabKeyDown(e, idx, availableModes.length, (nextIdx) =>
                        setModeTab(availableModes[nextIdx]!),
                      )
                    }
                  >
                    {renderModeIcon(modeKey)}
                    <span>
                      {MODE_TAB_META[modeKey].label} ({modeEval.totalScore}/100)
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              data-testid="hopban-report-actions"
              className="flex flex-wrap items-center gap-2 min-w-0 max-w-full"
            >
              <span className="vm-badge vm-badge-gold max-w-full whitespace-normal text-left">
                {activeEval.bondTypeLabelVi}
              </span>
              <button
                type="button"
                data-testid="hopban-copy-summary-btn"
                className="vm-btn vm-btn-sm min-h-[44px] inline-flex items-center gap-1.5"
                onClick={() => void handleCopySummary()}
              >
                {copiedSummary ? (
                  <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{copiedSummary ? 'Đã sao chép tóm tắt' : 'Sao chép tóm tắt Hợp Bàn'}</span>
              </button>
              <button
                type="button"
                data-testid="hopban-print-summary-btn"
                className="vm-btn vm-btn-sm min-h-[44px] inline-flex items-center gap-1.5"
                onClick={handlePrintSummary}
              >
                <Printer size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>In tóm tắt</span>
              </button>
            </div>
          </div>

          <div
            id="hopban-mode-tabpanel"
            role="tabpanel"
            aria-labelledby={`hopban-tab-${modeTab}`}
            tabIndex={0}
            className="flex flex-col gap-4 min-w-0"
          >
            {/* Score Banner with Radial Ring */}
            <div
              data-testid="hopban-score-banner"
              className="vm-callout vm-callout-gold min-w-0"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div className="min-w-0" style={{ flex: 1, minWidth: 'min(240px, 100%)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Star
                      key={`star-${idx}`}
                      size={16}
                      strokeWidth={1.5}
                      fill={idx < activeEval.starRating ? 'currentColor' : 'none'}
                      color={idx < activeEval.starRating ? 'var(--astral-gold-ink)' : 'var(--ink-muted)'}
                      aria-hidden="true"
                    />
                  ))}
                  <strong style={{ marginLeft: '0.35rem', color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                    {activeEval.ratingLabelVi}
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.65, color: 'var(--ink-deep)' }}>
                  {activeEval.headlineVi}
                </p>
              </div>

              <div className="min-w-0 flex items-center gap-3">
                <ScoreRing score={activeEval.totalScore} />
                <div className="min-w-0 text-left sm:text-right">
                  <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--vermilion-ink)', lineHeight: 1 }}>
                    {activeEval.totalScore}
                    <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--ink-muted)' }}>/100</span>
                  </div>
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                    Điểm tương hợp tổng thể
                  </div>
                </div>
              </div>
            </div>

            {/* Side-by-Side Core Chart Summaries */}
            <div className="min-w-0" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '0.75rem' }}>
              {[report.personA, report.personB].map((ps, idx) => {
                const psIsThreePillar = isThreePillarReport || ps.hasConfirmedHour === false;
                return (
                  <div
                    key={`${ps.label}-${idx}`}
                    className="min-w-0"
                    style={{
                      padding: '0.8rem 0.95rem',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-fine)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.8125rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                      minWidth: 0,
                    }}
                  >
                    <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                      {ps.label} · {ps.lunarYearCanChiVi}
                      {!psIsThreePillar ? ` (${ps.cucNameVi})` : ''}
                    </strong>
                    <div style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Nạp âm:</strong> {ps.napAmVi}
                    </div>

                    {psIsThreePillar ? (
                      <>
                        {ps.baziThreePillarsVi && (
                          <div style={{ color: 'var(--ink-secondary)' }}>
                            <strong>Bát Tự 3 trụ:</strong> {ps.baziThreePillarsVi}
                          </div>
                        )}
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Nhật Chủ Bát Tự:</strong> {ps.dayMasterVi} ({ps.dayMasterElementVi}) ·{' '}
                          <strong>Dụng/Hỷ Thần:</strong> {ps.dungThanElementVi}, {ps.hyThanElementVi}
                        </div>
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                          12 cung Tử Vi: Chưa áp dụng (thiếu giờ sinh)
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Hệ cốt cách:</strong> {ps.archetypeLabelVi}
                        </div>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Mệnh ({ps.menhBranchVi}):</strong> {(ps.menhMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                          {modeTab === 'CHA_ME_CON_CAI' ? (
                            <>
                              <strong>Phụ Mẫu:</strong>{' '}
                              {(ps.phuMauMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                              <strong>Tử Tức:</strong>{' '}
                              {(ps.tuTucMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                            </>
                          ) : modeTab === 'BAN_BE_DONG_NGHIEP' ? (
                            <>
                              <strong>Nô Bộc:</strong>{' '}
                              {(ps.noBocMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                              <strong>Huynh Đệ:</strong>{' '}
                              {(ps.huynhDeMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                            </>
                          ) : (
                            <>
                              <strong>{modeTab === 'HON_NHAN' ? 'Phu Thê' : 'Quan Lộc'}:</strong>{' '}
                              {((modeTab === 'HON_NHAN' ? ps.phuTheMajorStars : ps.quanLocMajorStars) ?? []).join(', ') || 'Vô Chính Diệu'}
                            </>
                          )}
                        </div>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Phúc Đức:</strong> {(ps.phucDucMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                          <strong>Tài Bạch:</strong> {(ps.taiBachMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                        </div>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Nhật Chủ Bát Tự:</strong> {ps.dayMasterVi} ({ps.dayMasterElementVi}) ·{' '}
                          <strong>Dụng/Hỷ Thần:</strong> {ps.dungThanElementVi}, {ps.hyThanElementVi}
                        </div>
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                          Vận hiện tại: {ps.activeDaiHanRange} (Cung {ps.activeDaiHanPalaceName})
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Palace Superposition */}
            {report.palaceSuperposition && !isThreePillarReport && (
              <div
                data-testid="hopban-palace-superposition"
                className="min-w-0"
                style={{
                  padding: '0.85rem 1rem',
                  background: 'var(--bg-recessed)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                  fontSize: '0.8125rem',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                    Chồng Bàn Tọa Độ Mệnh – Thân
                  </strong>
                  <span className="vm-badge vm-badge-gold">{report.palaceSuperposition.menhBranchRelationVi}</span>
                </div>
                <div style={{ color: 'var(--ink-secondary)' }}>
                  <strong>{report.personA.label} → {report.personB.label}:</strong> Mệnh đóng tại cung{' '}
                  {report.palaceSuperposition.aMenhInBPalace}, Thân tại cung {report.palaceSuperposition.aThanInBPalace}
                </div>
                <div style={{ color: 'var(--ink-secondary)' }}>
                  <strong>{report.personB.label} → {report.personA.label}:</strong> Mệnh đóng tại cung{' '}
                  {report.palaceSuperposition.bMenhInAPalace}, Thân tại cung {report.palaceSuperposition.bThanInAPalace}
                </div>
                {report.palaceSuperposition.notesVi.length > 0 && (
                  <ul style={{ margin: '0.2rem 0 0', paddingLeft: '1.1rem', color: 'var(--ink-secondary)' }}>
                    {report.palaceSuperposition.notesVi.map((note, idx) => (
                      <li key={`sup-note-${idx}`}>{note}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* 4-Trụ Bát Tự Resonance Highlights */}
            <div
              data-testid="hopban-bazi-resonance-card"
              className="min-w-0"
              style={{
                padding: '0.85rem 1rem',
                background: 'var(--bg-recessed)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                fontSize: '0.8125rem',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                <strong
                  className="inline-flex items-center gap-1.5"
                  style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}
                >
                  <Layers size={15} strokeWidth={1.6} aria-hidden="true" style={{ color: 'var(--astral-gold-ink)' }} />
                  <span>Cộng Hưởng Bát Tự Tứ Trụ &amp; Dụng Thần Bổ Trợ</span>
                </strong>
                <span className="vm-badge">
                  {report.personA.dayMasterVi} ({report.personA.dayMasterElementVi}) ↔ {report.personB.dayMasterVi} ({report.personB.dayMasterElementVi})
                </span>
              </div>
              <div style={{ color: 'var(--ink-secondary)' }}>
                <strong>Dụng / Hỷ Thần đối ứng:</strong> {report.personA.label} cần{' '}
                <strong style={{ color: 'var(--ink-deep)' }}>
                  {report.personA.dungThanElementVi}, {report.personA.hyThanElementVi}
                </strong>{' '}
                · {report.personB.label} cần{' '}
                <strong style={{ color: 'var(--ink-deep)' }}>
                  {report.personB.dungThanElementVi}, {report.personB.hyThanElementVi}
                </strong>
              </div>
              {baziResonanceHighlights.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-0.5">
                  {baziResonanceHighlights.slice(0, 4).map((item, idx) => (
                    <div
                      key={`bazi-res-${idx}`}
                      className="flex items-start gap-1.5"
                      style={{ color: item.kind === 'caution' ? 'var(--vermilion-ink)' : 'var(--ink-secondary)' }}
                    >
                      {item.kind === 'caution' ? (
                        <ShieldAlert size={14} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <CheckCircle2
                          size={14}
                          strokeWidth={1.5}
                          color="var(--elem-moc)"
                          className="shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bắc Phái Phi Tinh Analysis */}
            {report.bacPhaiAnalysis && !isThreePillarReport && (
              <div
                data-testid="hopban-bac-phai-analysis"
                className="min-w-0"
                style={{
                  padding: '0.8rem 0.95rem',
                  background: 'var(--bg-recessed)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                  fontSize: '0.8125rem',
                }}
              >
                <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  Luận Giải Bắc Phái Phi Tinh · Lai Nhân Cung &amp; Tự Hóa
                </strong>
                <div style={{ color: 'var(--ink-secondary)' }}>
                  <strong>Lai Nhân Cung:</strong> {report.personA.label} ({report.bacPhaiAnalysis.personALaiNhanPalace}) ·{' '}
                  {report.personB.label} ({report.bacPhaiAnalysis.personBLaiNhanPalace})
                </div>
                {report.bacPhaiAnalysis.laiNhanCrossHighlightsVi.map((item, idx) => (
                  <div key={`bp-ln-${idx}`} style={{ color: 'var(--ink-secondary)' }}>
                    • {item}
                  </div>
                ))}
                {report.bacPhaiAnalysis.tuHoaCollisionsVi.map((item, idx) => (
                  <div key={`bp-th-${idx}`} style={{ color: 'var(--astral-gold-ink)' }}>
                    • {item}
                  </div>
                ))}
                {report.bacPhaiAnalysis.songKyAlertsVi.map((item, idx) => (
                  <div key={`bp-sk-${idx}`} style={{ color: 'var(--vermilion-ink)' }}>
                    • {item}
                  </div>
                ))}
              </div>
            )}

            {/* 5 Pillars Breakdown */}
            <div className="min-w-0">
              <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                Phân Tích 5 Trụ Cột Tương Tác
              </h3>
              <div className="min-w-0" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {activeEval.pillars.map((pil) => {
                  const isNotApplicable = pil.applicable === false || pil.maxScore <= 0;
                  const pct =
                    pil.maxScore > 0
                      ? Math.min(100, Math.max(0, Math.round((pil.score / pil.maxScore) * 100)))
                      : 0;
                  return (
                    <div
                      key={pil.id}
                      className="min-w-0"
                      style={{
                        padding: '0.75rem 0.9rem',
                        border: '1px solid var(--border-fine)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-surface)',
                      }}
                    >
                      <div className="min-w-0" style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                        <strong style={{ fontSize: '0.875rem', color: 'var(--ink-deep)' }}>{pil.titleVi}</strong>
                        <span
                          className="mono"
                          style={{
                            fontSize: '0.8125rem',
                            fontWeight: 700,
                            color: isNotApplicable ? 'var(--ink-muted)' : 'var(--astral-gold-ink)',
                          }}
                        >
                          {isNotApplicable
                            ? pil.verdictVi || 'Chưa áp dụng (thiếu giờ sinh)'
                            : `${pil.score}/${pil.maxScore}đ · ${pil.verdictVi}`}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        style={{
                          height: '6px',
                          borderRadius: 'var(--radius-xs)',
                          background: 'var(--bg-recessed)',
                          overflow: 'hidden',
                          marginBottom: '0.45rem',
                        }}
                      >
                        {!isNotApplicable && (
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background:
                                pct >= 70
                                  ? 'var(--elem-moc)'
                                  : pct >= 50
                                    ? 'var(--astral-gold)'
                                    : 'var(--vermilion-anchor)',
                            }}
                          />
                        )}
                      </div>
                      {pil.highlightsVi.map((h, idx) => (
                        <div key={`${pil.id}-hl-${idx}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                          <CheckCircle2 size={14} strokeWidth={1.5} color="var(--elem-moc)" style={{ flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
                          <span>{h}</span>
                        </div>
                      ))}
                      {pil.cautionsVi.map((c, idx) => (
                        <div key={`${pil.id}-ct-${idx}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--vermilion-ink)', marginTop: '0.2rem' }}>
                          <ShieldAlert size={14} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cross-Chart Phi Hóa Flights (Grouped A -> B vs B -> A) */}
            {showPhiHoa && (
              <div className="min-w-0">
                <div className="min-w-0" style={{ margin: '0 0 0.55rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <ArrowLeftRight size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>Mạch Phi Hóa Bay Chéo Giữa Hai Lá Số</span>
                  </h3>
                  <TermHelpPopover term="Mạch Phi Hóa Bay Chéo" contentClassName={inline ? undefined : 'z-[120]'}>
                    Cách lá số người này kích hoạt cảm xúc, tài lộc hoặc áp lực lên cung của người kia. Phi Lộc/Khoa là nâng đỡ; Phi Kỵ là điểm dễ vướng mắc cần trao đổi rõ.
                  </TermHelpPopover>
                </div>
                <div className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'a-to-b',
                      title: `${report.personA.label} → ${report.personB.label}`,
                      items: flightsAToB,
                    },
                    {
                      key: 'b-to-a',
                      title: `${report.personB.label} → ${report.personA.label}`,
                      items: flightsBToA,
                    },
                  ]
                    .filter((grp) => grp.items.length > 0)
                    .map((grp) => (
                      <div
                        key={grp.key}
                        data-testid={`hopban-phi-hoa-group-${grp.key}`}
                        className="min-w-0 flex flex-col gap-2"
                      >
                        <div className="text-xs font-bold" style={{ color: 'var(--ink-deep)' }}>
                          {grp.title}
                        </div>
                        {grp.items.map((fl, i) => {
                          const flightImpact = fl.impactByMode?.[modeTab] ?? fl.impact;
                          const flightNote = fl.noteByMode?.[modeTab] ?? fl.noteVi;
                          const layerLabel = fl.sourceLayer
                            ? PHI_HOA_LAYER_LABELS[fl.sourceLayer]
                            : null;
                          return (
                            <div
                              key={`${fl.direction}-${fl.sourceLayer ?? 'BASE'}-${fl.transform}-${fl.targetPalaceName}-${i}`}
                              className="min-w-0 flex flex-col gap-1.5"
                              style={{
                                padding: '0.6rem 0.75rem',
                                background: 'var(--bg-recessed)',
                                border: '1px solid var(--border-fine)',
                                borderRadius: 'var(--radius-xs)',
                                fontSize: '0.8125rem',
                              }}
                            >
                              <div className="min-w-0 flex flex-wrap items-center justify-between gap-1.5">
                                <span
                                  className={`vm-badge max-w-full text-left whitespace-normal min-w-0 ${
                                    flightImpact === 'CAT'
                                      ? 'vm-badge-consensus'
                                      : flightImpact === 'CANH_BAO'
                                        ? 'vm-badge-vermilion'
                                        : ''
                                  }`}
                                >
                                  {fl.transform} ({fl.starName}) → {fl.targetPalaceName}
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                  {layerLabel && (
                                    <span className="vm-badge" style={{ fontSize: '0.75rem' }}>
                                      {layerLabel}
                                      {fl.sourcePalaceName ? ` (${fl.sourcePalaceName})` : ''}
                                    </span>
                                  )}
                                  {fl.isTuHoaCollision && (
                                    <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem' }}>
                                      Tự Hóa
                                    </span>
                                  )}
                                  {fl.isSongKyCollision && (
                                    <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem' }}>
                                      Song Kỵ
                                    </span>
                                  )}
                                </div>
                              </div>
                              {flightNote && (
                                <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                                  {flightNote}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Actionable Advice & Timing */}
            <div className="vm-callout min-w-0">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--ink-deep)', marginBottom: '0.4rem' }}>
                <Compass size={16} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
                <span>Nguyên tắc đồng hành &amp; Thời điểm thuận lợi</span>
              </div>
              <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', fontSize: '0.875rem', lineHeight: 1.65, color: 'var(--ink-deep)' }}>
                {activeEval.actionableAdviceVi.map((adv, idx) => (
                  <li key={`adv-${modeTab}-${idx}`}>{adv}</li>
                ))}
              </ul>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                <strong>Điểm rơi thời gian:</strong> {activeEval.bestTimingHintVi}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (inline) {
    return (
      <section
        data-testid="hopban-inline-workspace"
        aria-labelledby="hopban-workspace-title"
        className="vm-expert-card w-full max-w-[1040px] mx-auto min-w-0 flex flex-col gap-4"
      >
        {content}
      </section>
    );
  }

  return <div className="min-w-0 flex flex-col gap-4">{content}</div>;
}
