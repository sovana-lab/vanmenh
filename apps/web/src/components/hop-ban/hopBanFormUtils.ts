import { getCivilMonthDays } from '../../lib/constants';
import {
  createBlankBirthProfile,
  hasExactClock,
  type ActiveSiloMode,
  type BirthProfileState,
} from '../../lib/urlState';
import type { CompactPersonForm, HopBanHourMode, ResolvedSolarCoords } from './hopBanTypes';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function digitsOnly(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

export function parseIntStrict(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function hasValidLockedBranch(branch: number | null | undefined): branch is number {
  return typeof branch === 'number' && Number.isInteger(branch) && branch >= 0 && branch <= 11;
}

export function profileToForm(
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

export function matchesSavedProfile(
  f: CompactPersonForm,
  sp: BirthProfileState,
  fallback: string,
): boolean {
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

export function emptyPartner(gender: BirthProfileState['gender']): CompactPersonForm {
  return profileToForm(createBlankBirthProfile(), '', gender === 'male' ? 'female' : 'male');
}

export function applyDateOrIdentityEdit(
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

export function clearRectifiedBranch(form: CompactPersonForm): CompactPersonForm {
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

export function toggleUnknownHour(form: CompactPersonForm, checked: boolean): CompactPersonForm {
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

export function applyClockEdit(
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

export function validatePersonForm(label: string, form: CompactPersonForm): string | null {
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

export function formToProfile(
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
