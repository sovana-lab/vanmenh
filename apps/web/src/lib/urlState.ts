import { getCivilMonthDays, type CalendarMode, type LateZiPolicy, type LeapMonthPolicy } from '@sovana/geo-time';
import type { BirthTimeCertaintyMode, BirthTimeWindow } from '@sovana/solver';

export type ActiveSiloMode = 'nam-phai' | 'toan-thu';
export type JourneyStep = 1 | 2 | 3;
export type InputCalendarType = 'solar' | 'lunar';

export interface BirthProfileState {
  id: string;
  fullName: string;
  gender: 'male' | 'female';
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  inputCalendarType: InputCalendarType;
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  lunarIsLeapMonth: boolean;
  hourCertaintyMode: BirthTimeCertaintyMode;
  birthTimeWindow: BirthTimeWindow;
  birthLocation: string;
  currentLocation: string;
  calendarMode: CalendarMode;
  leapMonthPolicy: LeapMonthPolicy;
  lateZiPolicy: LateZiPolicy;
  activeSilo: ActiveSiloMode;
  targetYear: number;
  hospitalVerifiedHour: boolean;
  lockedShichenBranch: number | null;
  careerCategory: string;
}

export interface DemoPreset {
  id: string;
  tag: string;
  title: string;
  description: string;
  profile: BirthProfileState;
}

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: 'saigon-1968',
    tag: 'VÍ DỤ 01 · MÚI GIỜ SÀI GÒN TRƯỚC 1975 (UTC+8)',
    title: '1968 Sài Gòn · Giờ Đêm Mậu Thân',
    description:
      'Sinh 01:15 sáng tại Sài Gòn (15/05/1968): Áp dụng đúng múi giờ lịch sử miền Nam UTC+8, hiệu chỉnh Giờ Mặt Trời Thật lùi 53 phút về 00:22 (Giờ Tý).',
    profile: {
      id: 'saigon-1968',
      fullName: 'Nguyễn Minh Khôi (Sài Gòn 1968)',
      gender: 'male',
      year: 1968,
      month: 5,
      day: 15,
      hour: 1,
      minute: 15,
      inputCalendarType: 'solar',
      lunarYear: 1968,
      lunarMonth: 4,
      lunarDay: 19,
      lunarIsLeapMonth: false,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      birthLocation: 'Sài Gòn',
      currentLocation: 'Đà Lạt, Lâm Đồng',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      activeSilo: 'nam-phai',
      targetYear: new Date().getFullYear(),
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'engineering_tech',
    },
  },
  {
    id: 'hue-1985-leap',
    tag: 'VÍ DỤ 02 · THÁNG NHUẬN LỊCH VIỆT NAM 1985',
    title: '1985 Tháng 2 Nhuận VN · Sát Ranh Giờ Thìn',
    description:
      'Sinh 06:58 sáng tại Huế (16/04/1985 — tức 27/02 Nhuận Ất Sửu lịch Việt Nam, khác lịch Bắc Kinh): Cảnh báo giờ sinh nằm sát ranh giới chuyển canh giờ.',
    profile: {
      id: 'hue-1985-leap',
      fullName: 'Trần Thanh Nhã (Huế 1985)',
      gender: 'female',
      year: 1985,
      month: 4,
      day: 16,
      hour: 6,
      minute: 58,
      inputCalendarType: 'solar',
      lunarYear: 1985,
      lunarMonth: 2,
      lunarDay: 27,
      lunarIsLeapMonth: true,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      birthLocation: 'Thừa Thiên Huế',
      currentLocation: 'Đà Nẵng',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'split-15',
      lateZiPolicy: 'next-day',
      activeSilo: 'nam-phai',
      targetYear: new Date().getFullYear(),
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'medicine_research',
    },
  },
  {
    id: 'hanoi-hcmc-1996',
    tag: 'VÍ DỤ 03 · HƯỚNG LẬP NGHIỆP XA QUÊ (1.145 KM)',
    title: '1996 Hà Nội → TP.HCM · Nam Tiến 1.145 km',
    description:
      'Sinh 09:30 tại Quận Hoàn Kiếm (Hà Nội), vào lập nghiệp tại Quận 1 (TP.HCM): Tính khoảng cách và góc phương vị trắc địa chiếu vào cung Thiên Di.',
    profile: {
      id: 'hanoi-hcmc-1996',
      fullName: 'Lê Hoàng Bách (Hà Nội → TP.HCM)',
      gender: 'male',
      year: 1996,
      month: 10,
      day: 12,
      hour: 9,
      minute: 30,
      inputCalendarType: 'solar',
      lunarYear: 1996,
      lunarMonth: 9,
      lunarDay: 1,
      lunarIsLeapMonth: false,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      birthLocation: 'Quận Hoàn Kiếm, Hà Nội',
      currentLocation: 'Quận 1, Hồ Chí Minh',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      activeSilo: 'nam-phai',
      targetYear: new Date().getFullYear(),
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
      careerCategory: 'finance_business',
    },
  },
] as const;

const STORAGE_KEY = 'vanmenh.savedProfiles.v1';

function normalizeBirthTimeWindow(value: unknown): BirthTimeWindow {
  if (
    value === 'SANG' ||
    value === 'TRUA' ||
    value === 'CHIEU' ||
    value === 'TOI' ||
    value === 'DEM'
  ) {
    return value;
  }
  return 'SANG';
}

function normalizeHourCertaintyMode(value: unknown): BirthTimeCertaintyMode {
  if (value === 'TIME_WINDOW' || value === 'UNKNOWN') return value;
  return 'EXACT_TIME';
}

export function normalizeBirthProfile(raw: Partial<BirthProfileState>): BirthProfileState {
  const base = DEMO_PRESETS[0]!.profile;
  const merged = { ...base, ...raw };
  return {
    ...merged,
    inputCalendarType: raw.inputCalendarType === 'lunar' ? 'lunar' : 'solar',
    lunarYear:
      typeof raw.lunarYear === 'number' && Number.isInteger(raw.lunarYear)
        ? raw.lunarYear
        : merged.year,
    lunarMonth:
      typeof raw.lunarMonth === 'number' && Number.isInteger(raw.lunarMonth)
        ? raw.lunarMonth
        : merged.month,
    lunarDay:
      typeof raw.lunarDay === 'number' && Number.isInteger(raw.lunarDay)
        ? raw.lunarDay
        : merged.day,
    lunarIsLeapMonth: Boolean(raw.lunarIsLeapMonth),
    hourCertaintyMode: normalizeHourCertaintyMode(raw.hourCertaintyMode),
    birthTimeWindow: normalizeBirthTimeWindow(raw.birthTimeWindow),
  };
}

export function loadSavedProfiles(): BirthProfileState[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Partial<BirthProfileState> => Boolean(item) && typeof item === 'object')
      .map((item) => normalizeBirthProfile(item));
  } catch {
    return [];
  }
}

export function saveProfileToStorage(profile: BirthProfileState): BirthProfileState[] {
  const existing = loadSavedProfiles();
  const id = profile.id || `profile-${Date.now()}`;
  const updatedItem: BirthProfileState = { ...profile, id };
  const next = [updatedItem, ...existing.filter((p) => p.id !== id)].slice(0, 20);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteProfileFromStorage(id: string): BirthProfileState[] {
  const next = loadSavedProfiles().filter((p) => p.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export interface SerializeUrlOptions {
  maskName?: boolean;
}

function extractUrlParamString(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  const hashIdx = trimmed.indexOf('#');
  const queryIdx = trimmed.indexOf('?');

  if (hashIdx >= 0) {
    const afterHash = trimmed.slice(hashIdx + 1).replace(/^\?/, '');
    if (
      afterHash.includes('y=') ||
      afterHash.includes('ly=') ||
      afterHash.includes('name=') ||
      afterHash.includes('loc=')
    ) {
      return afterHash;
    }
  }

  if (queryIdx >= 0) {
    const end = hashIdx > queryIdx ? hashIdx : trimmed.length;
    return trimmed.slice(queryIdx + 1, end);
  }

  return trimmed.replace(/^[#?]+/, '');
}

export function serializeProfileToUrl(
  profile: BirthProfileState,
  step: JourneyStep = 1,
  options?: SerializeUrlOptions,
): string {
  const params = new URLSearchParams();
  if (options?.maskName) {
    params.set('name', 'Ẩn danh');
    params.set('mask', '1');
  } else {
    params.set('name', profile.fullName);
  }
  params.set('g', profile.gender);
  params.set('y', String(profile.year));
  params.set('m', String(profile.month));
  params.set('d', String(profile.day));
  params.set('h', String(profile.hour));
  params.set('min', String(profile.minute));
  params.set('calin', profile.inputCalendarType);
  params.set('ly', String(profile.lunarYear));
  params.set('lm', String(profile.lunarMonth));
  params.set('ld', String(profile.lunarDay));
  if (profile.lunarIsLeapMonth) params.set('lleap', '1');
  params.set('hmode', profile.hourCertaintyMode);
  params.set('twin', profile.birthTimeWindow);
  params.set('loc', profile.birthLocation);
  if (profile.currentLocation.trim()) {
    params.set('dest', profile.currentLocation.trim());
  }
  params.set('silo', profile.activeSilo);
  params.set('yr', String(profile.targetYear));
  params.set('cal', profile.calendarMode);
  params.set('leap', profile.leapMonthPolicy);
  if (profile.hospitalVerifiedHour) params.set('hosp', '1');
  if (profile.lockedShichenBranch !== null) {
    params.set('lock', String(profile.lockedShichenBranch));
  }
  params.set('step', String(step));
  const base = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  return `${base}#${params.toString()}`;
}

export function parseProfileFromUrl(input: string): {
  profile: BirthProfileState;
  step: JourneyStep;
} | null {
  const paramString = extractUrlParamString(input);
  if (!paramString) return null;
  const params = new URLSearchParams(paramString);
  if (!params.has('y') || !params.has('loc')) return null;

  const base = DEMO_PRESETS[0]!.profile;
  const year = Math.trunc(Number(params.get('y')));
  const monthRaw = Math.trunc(Number(params.get('m') ?? 1));
  const dayRaw = Math.trunc(Number(params.get('d') ?? 1));
  const hourRaw = Math.trunc(Number(params.get('h') ?? 12));
  const minuteRaw = Math.trunc(Number(params.get('min') ?? 0));
  if (!Number.isFinite(year) || year < 1900 || year > 2100) return null;

  const month = Math.min(12, Math.max(1, Number.isFinite(monthRaw) ? monthRaw : 1));
  const maxDays = getCivilMonthDays(year, month);
  const day = Math.min(maxDays, Math.max(1, Number.isFinite(dayRaw) ? dayRaw : 1));
  const hour = Math.min(23, Math.max(0, Number.isFinite(hourRaw) ? hourRaw : 12));
  const minute = Math.min(59, Math.max(0, Number.isFinite(minuteRaw) ? minuteRaw : 0));

  const inputCalendarType: InputCalendarType =
    params.get('calin') === 'lunar' ? 'lunar' : 'solar';
  const lunarYearRaw = Math.trunc(Number(params.get('ly') ?? year));
  const lunarMonthRaw = Math.trunc(Number(params.get('lm') ?? month));
  const lunarDayRaw = Math.trunc(Number(params.get('ld') ?? day));
  const lunarYear =
    Number.isFinite(lunarYearRaw) && lunarYearRaw >= 1899 && lunarYearRaw <= 2101
      ? lunarYearRaw
      : year;
  const lunarMonth = Math.min(
    12,
    Math.max(1, Number.isFinite(lunarMonthRaw) ? lunarMonthRaw : month),
  );
  const lunarDay = Math.min(30, Math.max(1, Number.isFinite(lunarDayRaw) ? lunarDayRaw : day));
  const lunarIsLeapMonth = params.get('lleap') === '1';

  const hourCertaintyMode = normalizeHourCertaintyMode(params.get('hmode'));
  const birthTimeWindow = normalizeBirthTimeWindow(params.get('twin'));

  const lockParam = params.get('lock');
  const stepRaw = Number(params.get('step') ?? 1);
  const step: JourneyStep = stepRaw === 2 ? 2 : stepRaw === 3 ? 3 : 1;
  const fallbackYear = new Date().getFullYear();

  return {
    step,
    profile: {
      ...base,
      id: `url-${year}-${month}-${day}`,
      fullName:
        params.get('name') ?? (params.get('mask') === '1' ? 'Ẩn danh' : 'Hồ Sơ Chia Sẻ'),
      gender: params.get('g') === 'female' ? 'female' : 'male',
      year,
      month,
      day,
      hour,
      minute,
      inputCalendarType,
      lunarYear,
      lunarMonth,
      lunarDay,
      lunarIsLeapMonth,
      hourCertaintyMode,
      birthTimeWindow,
      birthLocation: params.get('loc') ?? 'Hà Nội',
      currentLocation: params.get('dest') ?? '',
      activeSilo: params.get('silo') === 'toan-thu' ? 'toan-thu' : 'nam-phai',
      targetYear: Number(params.get('yr') ?? fallbackYear) || fallbackYear,
      calendarMode:
        params.get('cal') === 'VN_UTC7'
          ? 'VN_UTC7'
          : params.get('cal') === 'CN_UTC8'
            ? 'CN_UTC8'
            : 'VN_HISTORICAL',
      leapMonthPolicy:
        params.get('leap') === 'split-15'
          ? 'split-15'
          : params.get('leap') === 'next-month'
            ? 'next-month'
            : 'keep',
      hospitalVerifiedHour:
        hourCertaintyMode === 'EXACT_TIME' && params.get('hosp') === '1',
      lockedShichenBranch: lockParam !== null && lockParam !== '' ? Number(lockParam) : null,
    },
  };
}
