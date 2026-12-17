import type {
  BirthTimeCertaintyMode,
  BirthTimeMode,
  BirthTimeWindow,
  CalendarMode,
  LateZiPolicy,
  LeapMonthPolicy,
} from '../types/viewModels';
import { getCivilMonthDays } from './constants';

export type ActiveSiloMode = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
export type JourneyStep = 1 | 2 | 3;
export type SacredRealm = 'thien-thoi' | 'tu-vi' | 'khao-gio' | 'bat-tu' | 'gieo-que' | 'chon-ngay';
export type PrimaryTabId = 'tong-quan' | 'la-so' | 'cong-cu';
export type OverviewSubView = 'bat-mach' | 'chuyen-gia';
export type ToolSubTabId =
  | 'hoi-chuyen-gia'
  | 'chon-ngay'
  | 'ky-mon'
  | 'hop-ban'
  | 'bazi-liuyao'
  | 'khao-gio';

export interface PrimaryTabResolution {
  primaryTab: PrimaryTabId;
  overviewSubView?: OverviewSubView;
  toolSubTab?: ToolSubTabId;
}

export type ExpertTabId =
  | 'bat-mach'
  | 'la-so'
  | 'chuyen-gia'
  | 'hoi-chuyen-gia'
  | 'chon-ngay'
  | 'mo-rong';
export type InputCalendarType = 'solar' | 'lunar';

export function mapRealmToExpertTab(realm: SacredRealm): ExpertTabId {
  switch (realm) {
    case 'tu-vi':
      return 'bat-mach';
    case 'chon-ngay':
      return 'chon-ngay';
    case 'khao-gio':
    case 'bat-tu':
    case 'gieo-que':
      return 'mo-rong';
    default:
      return 'bat-mach';
  }
}

export function mapExpertTabToRealm(tab: ExpertTabId): SacredRealm {
  switch (tab) {
    case 'chon-ngay':
      return 'chon-ngay';
    case 'mo-rong':
      return 'bat-tu';
    default:
      return 'tu-vi';
  }
}

export function mapPrimaryTabToRealm(
  primaryTab: PrimaryTabId,
  toolSubTab?: ToolSubTabId,
): SacredRealm {
  if (primaryTab === 'cong-cu') {
    switch (toolSubTab) {
      case 'chon-ngay':
        return 'chon-ngay';
      case 'khao-gio':
        return 'khao-gio';
      case 'bazi-liuyao':
        return 'bat-tu';
      default:
        return 'tu-vi';
    }
  }
  return 'tu-vi';
}

export function parseExpertTabParam(raw: string | null): ExpertTabId | null {
  switch (raw) {
    case 'tong-quan':
    case 'bat-mach':
    case 'tu-vi':
      return 'bat-mach';
    case 'la-so':
      return 'la-so';
    case 'chuyen-gia':
    case 'sau-chuong':
      return 'chuyen-gia';
    case 'hoi-chuyen-gia':
      return 'hoi-chuyen-gia';
    case 'chon-ngay':
      return 'chon-ngay';
    case 'cong-cu':
    case 'ky-mon':
    case 'hop-ban':
    case 'tien-ich':
    case 'bazi-liuyao':
    case 'mo-rong':
    case 'khao-gio':
    case 'bat-tu':
    case 'gieo-que':
      return 'mo-rong';
    default:
      return null;
  }
}

function resolveSingleTabParam(
  raw: string | null,
  subRaw: string | null = null,
): PrimaryTabResolution | null {
  switch (raw) {
    case 'tong-quan':
      return {
        primaryTab: 'tong-quan',
        overviewSubView: subRaw === 'chuyen-gia' ? 'chuyen-gia' : 'bat-mach',
      };
    case 'bat-mach':
    case 'tu-vi':
    case 'thien-thoi':
      return { primaryTab: 'tong-quan', overviewSubView: 'bat-mach' };
    case 'chuyen-gia':
    case 'sau-chuong':
      return { primaryTab: 'tong-quan', overviewSubView: 'chuyen-gia' };
    case 'la-so':
      return { primaryTab: 'la-so' };
    case 'hoi-chuyen-gia':
      return { primaryTab: 'cong-cu', toolSubTab: 'hoi-chuyen-gia' };
    case 'chon-ngay':
      return { primaryTab: 'cong-cu', toolSubTab: 'chon-ngay' };
    case 'ky-mon':
      return { primaryTab: 'cong-cu', toolSubTab: 'ky-mon' };
    case 'hop-ban':
    case 'tien-ich':
      return { primaryTab: 'cong-cu', toolSubTab: 'hop-ban' };
    case 'mo-rong':
    case 'khao-gio':
      return { primaryTab: 'cong-cu', toolSubTab: 'khao-gio' };
    case 'bat-tu':
    case 'gieo-que':
    case 'bazi-liuyao':
      return { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' };
    case 'cong-cu':
      return {
        primaryTab: 'cong-cu',
        toolSubTab:
          subRaw === 'hoi-chuyen-gia' ||
          subRaw === 'chon-ngay' ||
          subRaw === 'ky-mon' ||
          subRaw === 'hop-ban' ||
          subRaw === 'bazi-liuyao' ||
          subRaw === 'khao-gio'
            ? subRaw
            : subRaw === 'gieo-que' || subRaw === 'bat-tu'
              ? 'bazi-liuyao'
              : 'hoi-chuyen-gia',
      };
    default:
      return null;
  }
}

export function parsePrimaryTabAndSubView(
  search: string,
  hash = '',
): PrimaryTabResolution {
  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    const q = trimmedSearch.startsWith('?') ? trimmedSearch.slice(1) : trimmedSearch;
    const searchParams = new URLSearchParams(q);
    const sub = searchParams.get('sub');
    const fromTab = resolveSingleTabParam(searchParams.get('tab'), sub);
    if (fromTab) return fromTab;
    const fromRealm = resolveSingleTabParam(searchParams.get('realm'), sub);
    if (fromRealm) return fromRealm;
    if (searchParams.get('step') === '2') {
      return { primaryTab: 'cong-cu', toolSubTab: 'khao-gio' };
    }
  }

  const trimmedHash = hash.trim();
  if (trimmedHash) {
    const h = trimmedHash.replace(/^[#?]+/, '');
    const hashParams = new URLSearchParams(h);
    const sub = hashParams.get('sub');
    const fromTab = resolveSingleTabParam(hashParams.get('tab'), sub);
    if (fromTab) return fromTab;
    const fromRealm = resolveSingleTabParam(hashParams.get('realm'), sub);
    if (fromRealm) return fromRealm;
    if (hashParams.get('step') === '2') {
      return { primaryTab: 'cong-cu', toolSubTab: 'khao-gio' };
    }
  }

  return { primaryTab: 'tong-quan', overviewSubView: 'bat-mach' };
}

export function parseTabOverrideFromUrl(search: string, hash = ''): ExpertTabId | null {
  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    const q = trimmedSearch.startsWith('?') ? trimmedSearch.slice(1) : trimmedSearch;
    const searchParams = new URLSearchParams(q);
    const fromSearch = parseExpertTabParam(searchParams.get('tab') ?? searchParams.get('realm'));
    if (fromSearch) return fromSearch;
  }
  const trimmedHash = hash.trim();
  if (trimmedHash) {
    const h = trimmedHash.replace(/^[#?]+/, '');
    const hashParams = new URLSearchParams(h);
    const fromHash = parseExpertTabParam(hashParams.get('tab'));
    if (fromHash) return fromHash;
  }
  return null;
}

export function formatCalendarModeVi(mode: string): string {
  switch (mode) {
    case 'CN_UTC8':
      return 'Lịch UTC+8';
    case 'VN_HISTORICAL':
    case 'VN_UTC7':
    default:
      return 'Lịch Việt Nam';
  }
}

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
  timeMode?: BirthTimeMode;
  activeSilo: ActiveSiloMode;
  targetYear: number;
  hospitalVerifiedHour: boolean;
  lockedShichenBranch: number | null;
  careerCategory: string;
  hasBirthDate?: boolean;
  hasBirthTime?: boolean;
  // Older shared or stored times carry no assertion about who chose them.
  hourOrigin?: 'entered' | 'manual' | 'estimated' | 'legacy';
}

// ponytail: fresh visitors get a clean empty form instead of someone else's sample profile
export function createBlankBirthProfile(): BirthProfileState {
  return {
    id: 'blank',
    fullName: '',
    gender: 'male',
    year: 1995,
    month: 1,
    day: 1,
    hour: 9,
    minute: 0,
    inputCalendarType: 'solar',
    lunarYear: 1994,
    lunarMonth: 12,
    lunarDay: 1,
    lunarIsLeapMonth: false,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    birthLocation: '',
    currentLocation: '',
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    activeSilo: 'nam-phai',
    targetYear: new Date().getFullYear(),
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: '',
    hasBirthDate: false,
    hasBirthTime: false,
  };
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
    tag: 'MẪU 01 · SÀI GÒN 1968',
    title: 'Sài Gòn 1968',
    description:
      'Sinh 01:15 sáng tại Sài Gòn (15/05/1968): tự động quy đổi theo múi giờ lịch sử miền Nam trước 1975.',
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
    tag: 'MẪU 02 · HUẾ 1985',
    title: 'Huế 1985 (Tháng nhuận)',
    description:
      'Sinh 06:58 sáng tại Huế (16/04/1985 — tức 27/02 nhuận Âm lịch Việt Nam), giờ sinh gần ranh giới chuyển giờ.',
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
    tag: 'MẪU 03 · HÀ NỘI → TP.HCM',
    title: 'Hà Nội → TP.HCM 1996',
    description:
      'Sinh 09:30 tại Hà Nội (12/10/1996), chuyển vào làm việc tại TP.HCM — giúp xem ảnh hưởng khi đi xa lập nghiệp.',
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
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'finance_business',
    },
  },
] as const;

const STORAGE_KEY = 'vanmenh.savedProfiles.v1';
let saveProfileSeq = 0;

function generateSavedProfileId(): string {
  saveProfileSeq += 1;
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `custom-${globalThis.crypto.randomUUID()}`;
  }
  return `custom-${Date.now()}-${saveProfileSeq}-${Math.random().toString(36).slice(2, 7)}`;
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/g;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function sanitizeText(raw: unknown, maxLen = 120): string {
  if (typeof raw !== 'string' || !raw) return '';
  return raw.replace(CONTROL_CHARS_RE, '').slice(0, maxLen);
}

function coerceFiniteInt(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.trunc(value) : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  }
  return null;
}

function coerceIntInRange(value: unknown, min: number, max: number, fallback: number): number {
  const n = coerceFiniteInt(value);
  return n !== null && n >= min && n <= max ? n : fallback;
}

function coerceClampedInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = coerceFiniteInt(value);
  return n !== null ? Math.min(max, Math.max(min, n)) : fallback;
}

function normalizeCalendarMode(value: unknown): CalendarMode {
  if (value === 'VN_UTC7' || value === 'CN_UTC8' || value === 'VN_HISTORICAL') return value;
  return 'VN_HISTORICAL';
}

function normalizeLeapMonthPolicy(value: unknown): LeapMonthPolicy {
  if (value === 'keep' || value === 'split-15' || value === 'next-month' || value === 'prev-month') {
    return value;
  }
  return 'keep';
}

function normalizeLateZiPolicy(value: unknown): LateZiPolicy {
  return value === 'current-day' ? 'current-day' : 'next-day';
}

function normalizeTimeMode(value: unknown): BirthTimeMode {
  return value === 'true-solar' ? 'true-solar' : 'civil';
}

function normalizeActiveSilo(value: unknown): ActiveSiloMode {
  if (value === 'toan-thu' || value === 'bac-phai-phi-tinh' || value === 'nam-phai') return value;
  return 'nam-phai';
}

function normalizeHourOrigin(value: unknown): NonNullable<BirthProfileState['hourOrigin']> {
  if (value === 'entered' || value === 'manual' || value === 'estimated' || value === 'legacy') {
    return value;
  }
  return 'legacy';
}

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

export function hasExactClock(p: Partial<BirthProfileState>): boolean {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  return (p.hourCertaintyMode ?? 'EXACT_TIME') === 'EXACT_TIME' && p.hasBirthTime !== false &&
    Number.isInteger(p.hour) && p.hour! >= 0 && p.hour! <= 23 &&
    Number.isInteger(p.minute) && p.minute! >= 0 && p.minute! <= 59;
}

// Note: hasExactClock stays provenance-neutral so HopBanModal can still display
// its unconfirmed warning for legacy/estimated profiles; resolution/normalization
// paths explicitly reject hourOrigin === 'estimated' as a confirmed clock.
export function hasResolvedHour(profile: BirthProfileState): boolean {
  return (hasExactClock(profile) && profile.hourOrigin !== 'estimated') || profile.lockedShichenBranch != null;
}

export function mergeBirthProfileUpdate(profile: BirthProfileState, patch: Partial<BirthProfileState>): BirthProfileState {
  const changed = (['year', 'month', 'day', 'birthLocation'] as const).some(
    key => patch[key] !== undefined && patch[key] !== profile[key],
  );
  return changed ? { ...profile, ...patch, lockedShichenBranch: null, hospitalVerifiedHour: false,
    ...(profile.lockedShichenBranch != null
      ? { hasBirthTime: false, hourCertaintyMode: 'UNKNOWN' as const, ...(patch.hourOrigin === undefined ? { hourOrigin: undefined } : {}) }
      : {}) }
    : { ...profile, ...patch };
}

export function normalizeBirthProfile(raw: Partial<BirthProfileState> | unknown): BirthProfileState {
  const base = createBlankBirthProfile();
  if (!isPlainObject(raw)) {
    return base;
  }
  const hourOrigin = normalizeHourOrigin(raw.hourOrigin);
  const exact = hasExactClock(raw as Partial<BirthProfileState>) && hourOrigin !== 'estimated';
  const mode = normalizeHourCertaintyMode(raw.hourCertaintyMode);
  const rawYear = coerceFiniteInt(raw.year);
  const rawMonth = coerceFiniteInt(raw.month);
  const rawDay = coerceFiniteInt(raw.day);
  const hasValidBirthDate =
    rawYear !== null && rawYear >= 1900 && rawYear <= 2100 &&
    rawMonth !== null && rawMonth >= 1 && rawMonth <= 12 &&
    rawDay !== null && rawDay >= 1 && rawDay <= getCivilMonthDays(rawYear, rawMonth);
  const hasBirthDate = typeof raw.hasBirthDate === 'boolean' ? raw.hasBirthDate : hasValidBirthDate;
  const lock = raw.lockedShichenBranch;
  const validLock = typeof lock === 'number' && Number.isInteger(lock) && lock >= 0 && lock < 12;
  // Saved or shared branches with no provenance came from the old quiz. Keep a
  // branch only when a person chose it, so an estimate never reads as an hour.
  const lockHasUserEvidence = hourOrigin === 'entered' || hourOrigin === 'manual';
  const hourCertaintyMode = !exact && mode === 'EXACT_TIME' && raw.hasBirthDate !== false
    ? 'UNKNOWN' : mode;

  const year = rawYear !== null && rawYear >= 1900 && rawYear <= 2100 ? rawYear : base.year;
  const month = rawMonth !== null ? Math.min(12, Math.max(1, rawMonth)) : base.month;
  const maxDays = getCivilMonthDays(year, month);
  const day = rawDay !== null ? Math.min(maxDays, Math.max(1, rawDay)) : Math.min(base.day, maxDays);
  const hour = !exact && hourCertaintyMode === 'UNKNOWN'
    ? 12
    : coerceIntInRange(raw.hour, 0, 23, base.hour);
  const minute = !exact && hourCertaintyMode === 'UNKNOWN'
    ? 0
    : coerceIntInRange(raw.minute, 0, 59, base.minute);
  const lunarYear = coerceIntInRange(raw.lunarYear, 1899, 2101, year);
  const lunarMonth = coerceClampedInt(raw.lunarMonth, 1, 12, month);
  const lunarDay = coerceClampedInt(raw.lunarDay, 1, 30, Math.min(30, day));
  const id = sanitizeText(raw.id, 120).trim() || base.id;

  return {
    id,
    fullName: sanitizeText(raw.fullName, 120),
    gender: raw.gender === 'female' ? 'female' : 'male',
    year,
    month,
    day,
    hour,
    minute,
    inputCalendarType: raw.inputCalendarType === 'lunar' ? 'lunar' : 'solar',
    lunarYear,
    lunarMonth,
    lunarDay,
    lunarIsLeapMonth: raw.lunarIsLeapMonth === true,
    hourCertaintyMode,
    birthTimeWindow: normalizeBirthTimeWindow(raw.birthTimeWindow),
    birthLocation: sanitizeText(raw.birthLocation, 120),
    currentLocation: sanitizeText(raw.currentLocation, 120),
    calendarMode: normalizeCalendarMode(raw.calendarMode),
    leapMonthPolicy: normalizeLeapMonthPolicy(raw.leapMonthPolicy),
    lateZiPolicy: normalizeLateZiPolicy(raw.lateZiPolicy),
    timeMode: normalizeTimeMode(raw.timeMode),
    activeSilo: normalizeActiveSilo(raw.activeSilo),
    targetYear: coerceIntInRange(raw.targetYear, 1900, 2100, base.targetYear),
    hospitalVerifiedHour: false,
    lockedShichenBranch: validLock && lockHasUserEvidence ? lock : null,
    careerCategory: sanitizeText(raw.careerCategory, 80),
    hasBirthDate,
    hasBirthTime: exact,
    hourOrigin,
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
      .filter((item): item is Record<string, unknown> => isPlainObject(item))
      .map((item) => normalizeBirthProfile(item));
  } catch {
    return [];
  }
}

export function saveProfileToStorage(profile: BirthProfileState): BirthProfileState[] {
  const existing = loadSavedProfiles();
  if (profile.hasBirthDate === false || profile.id === 'blank') {
    return existing;
  }
  const isPlaceholderId = !profile.id || profile.id === 'custom' || profile.id === 'blank';
  const id = isPlaceholderId ? generateSavedProfileId() : profile.id;
  const updatedItem: BirthProfileState = { ...profile, id, hasBirthDate: true };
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
  realm?: SacredRealm;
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
  } else if (profile.fullName.trim()) {
    params.set('name', profile.fullName.trim());
  }
  params.set('g', profile.gender);
  params.set('y', String(profile.year));
  params.set('m', String(profile.month));
  params.set('d', String(profile.day));
  if ((hasExactClock(profile) && profile.hourOrigin !== 'estimated') || profile.hourCertaintyMode === 'TIME_WINDOW') {
    params.set('h', String(profile.hour));
    params.set('min', String(profile.minute));
  }
  if (hasResolvedHour(profile) && profile.hourOrigin && profile.hourOrigin !== 'legacy') {
    params.set('hs', profile.hourOrigin);
  }
  if (profile.lateZiPolicy === 'current-day') params.set('zi', 'current-day');
  params.set('calin', profile.inputCalendarType);
  // ponytail: omit stale lunar params when calin=solar so preset ly=1968 never leaks into solar URLs
  if (profile.inputCalendarType === 'lunar') {
    params.set('ly', String(profile.lunarYear));
    params.set('lm', String(profile.lunarMonth));
    params.set('ld', String(profile.lunarDay));
    if (profile.lunarIsLeapMonth) params.set('lleap', '1');
  }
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
  if (profile.timeMode === 'true-solar') params.set('tm', 'solar');
  if (profile.lockedShichenBranch !== null) {
    params.set('lock', String(profile.lockedShichenBranch));
  }
  params.set('step', String(step));
  if (options?.realm) {
    params.set('realm', options.realm);
  }
  const base = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  return `${base}#${params.toString()}`;
}

function parseRealmParam(raw: string | null, step: JourneyStep): SacredRealm {
  if (
    raw === 'thien-thoi' ||
    raw === 'tu-vi' ||
    raw === 'khao-gio' ||
    raw === 'bat-tu' ||
    raw === 'gieo-que' ||
    raw === 'chon-ngay'
  ) {
    return raw;
  }
  if (step === 2) return 'khao-gio';
  if (step === 3) return 'tu-vi';
  return 'thien-thoi';
}

function extractQueryTabRaw(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const queryIdx = trimmed.indexOf('?');
  if (queryIdx < 0) return null;
  const hashIdx = trimmed.indexOf('#');
  if (hashIdx >= 0 && hashIdx < queryIdx) return null;
  const queryPart = trimmed.slice(queryIdx + 1, hashIdx >= 0 ? hashIdx : trimmed.length);
  const queryParams = new URLSearchParams(queryPart);
  return queryParams.get('tab');
}

function parseRealmOrTab(
  queryTabRaw: string | null,
  hashTabRaw: string | null,
  realmRaw: string | null,
  step: JourneyStep,
): SacredRealm {
  const explicitTabRaw = queryTabRaw ?? hashTabRaw;
  if (explicitTabRaw !== null) {
    if (
      explicitTabRaw === 'thien-thoi' ||
      explicitTabRaw === 'tu-vi' ||
      explicitTabRaw === 'khao-gio' ||
      explicitTabRaw === 'bat-tu' ||
      explicitTabRaw === 'gieo-que' ||
      explicitTabRaw === 'chon-ngay'
    ) {
      return explicitTabRaw;
    }
    const mappedTab = parseExpertTabParam(explicitTabRaw);
    if (mappedTab) {
      return mapExpertTabToRealm(mappedTab);
    }
  }
  return parseRealmParam(realmRaw, step);
}

function sanitizeUrlText(raw: string | null, maxLen = 120): string {
  return sanitizeText(raw, maxLen);
}

export function parseProfileFromUrl(input: string): {
  profile: BirthProfileState;
  step: JourneyStep;
  realm: SacredRealm;
  maskName: boolean;
} | null {
  const paramString = extractUrlParamString(input);
  if (!paramString) return null;
  const params = new URLSearchParams(paramString);
  if (!params.has('y') || !params.has('loc')) return null;

  const base = createBlankBirthProfile();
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

  const requestedMode = normalizeHourCertaintyMode(params.get('hmode'));
  const origin = params.get('hs');
  const hourOrigin = origin === 'manual' || origin === 'estimated' || origin === 'entered' ? origin : 'legacy';
  const hasClock = /^\d{1,2}$/.test(params.get('h') ?? '') && /^\d{1,2}$/.test(params.get('min') ?? '') &&
    hourRaw >= 0 && hourRaw <= 23 && minuteRaw >= 0 && minuteRaw <= 59 &&
    hourOrigin !== 'estimated';
  const hourCertaintyMode = requestedMode === 'EXACT_TIME' && !hasClock ? 'UNKNOWN' : requestedMode;
  const birthTimeWindow = normalizeBirthTimeWindow(params.get('twin'));

  const lockParam = params.get('lock');
  const lockParsed =
    lockParam !== null && lockParam.trim() !== '' ? Number(lockParam) : Number.NaN;
  const validLock =
    Number.isInteger(lockParsed) && lockParsed >= 0 && lockParsed <= 11 ? lockParsed : null;
  // A lock was the old quiz's self-estimated branch. It only survives when the
  // link says a person chose it and carries no clock; otherwise it would turn
  // an estimate into a reading. A recorded clock always wins over a branch.
  const lockedShichenBranch =
    validLock !== null && !hasClock && (hourOrigin === 'entered' || hourOrigin === 'manual')
      ? validLock
      : null;

  const stepRaw = Number(params.get('step') ?? 1);
  const step: JourneyStep = stepRaw === 2 ? 2 : stepRaw === 3 ? 3 : 1;
  const fallbackYear = new Date().getFullYear();
  const yrParam = params.get('yr');
  const yrParsed =
    yrParam !== null && yrParam.trim() !== '' ? Number(yrParam) : Number.NaN;
  const targetYear =
    Number.isInteger(yrParsed) && yrParsed >= 1900 && yrParsed <= 2100
      ? yrParsed
      : fallbackYear;

  const maskName = params.get('mask') === '1';
  const queryTabRaw = extractQueryTabRaw(input);
  const sanitizedName = sanitizeUrlText(params.get('name'));
  const sanitizedLoc = sanitizeUrlText(params.get('loc')) || 'Hà Nội';
  const sanitizedDest = sanitizeUrlText(params.get('dest'));

  return {
    step,
    realm: parseRealmOrTab(queryTabRaw, params.get('tab'), params.get('realm'), step),
    maskName,
    profile: {
      ...base,
      id: `url-${year}-${month}-${day}`,
      fullName: maskName ? 'Ẩn danh' : sanitizedName,
      hasBirthDate: true,
      hasBirthTime: hourCertaintyMode === 'EXACT_TIME',
      hourOrigin,
      lateZiPolicy: params.get('zi') === 'current-day' ? 'current-day' : 'next-day',
      gender: params.get('g') === 'female' ? 'female' : 'male',
      year,
      month,
      day,
      hour: !hasClock && hourCertaintyMode === 'UNKNOWN' ? 12 : hour,
      minute: !hasClock && hourCertaintyMode === 'UNKNOWN' ? 0 : minute,
      inputCalendarType,
      lunarYear,
      lunarMonth,
      lunarDay,
      lunarIsLeapMonth,
      hourCertaintyMode,
      birthTimeWindow,
      birthLocation: sanitizedLoc,
      currentLocation: sanitizedDest,
      activeSilo:
        params.get('silo') === 'toan-thu'
          ? 'toan-thu'
          : params.get('silo') === 'bac-phai-phi-tinh'
            ? 'bac-phai-phi-tinh'
            : 'nam-phai',
      targetYear,
      calendarMode:
        params.get('cal') === 'VN_UTC7'
          ? 'VN_UTC7'
          : params.get('cal') === 'CN_UTC8'
            ? 'CN_UTC8'
            : 'VN_HISTORICAL',
      leapMonthPolicy: normalizeLeapMonthPolicy(params.get('leap')),
      timeMode: params.get('tm') === 'solar' ? 'true-solar' : 'civil',
      hospitalVerifiedHour: false,
      lockedShichenBranch,
    },
  };
}
