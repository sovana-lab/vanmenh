import {
  createBlankBirthProfile,
  loadSavedProfiles,
  parsePrimaryTabAndSubView,
  parseProfileFromUrl,
  parseTabOverrideFromUrl,
  type BirthProfileState,
  type OverviewSubView,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';

export const DEMO_PROFILE_ID = 'demo-minh-an-1995';

export function createDemoBirthProfile(): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: DEMO_PROFILE_ID,
    fullName: 'Lá Số Mẫu · Minh An',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    inputCalendarType: 'solar',
    lunarYear: 1995,
    lunarMonth: 5,
    lunarDay: 18,
    lunarIsLeapMonth: false,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    activeSilo: 'nam-phai',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
  };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export interface InitialEastState {
  profile: BirthProfileState;
  hasCast: boolean;
  primaryTab: PrimaryTabId;
  overviewSubView: OverviewSubView;
  toolSubTab: ToolSubTabId;
}

export function getInitialEastState(): InitialEastState {
  if (typeof window !== 'undefined') {
    const search = window.location.search;
    const hash = window.location.hash;
    const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const hashParams = new URLSearchParams(hash.replace(/^[#?]+/, ''));
    const isStep2 = searchParams.get('step') === '2' || hashParams.get('step') === '2';
    const isDemoRequested =
      searchParams.get('demo') === '1' ||
      searchParams.get('demo') === 'true' ||
      hashParams.get('demo') === '1' ||
      hashParams.get('demo') === 'true';

    const tabOverride = parseTabOverrideFromUrl(search, hash);
    const resolved = parsePrimaryTabAndSubView(search, hash);
    const combinedUrl = search && hash ? `${search}${hash}` : hash || search;
    const parsed = parseProfileFromUrl(combinedUrl);
    if (parsed) {
      const hasCast = parsed.step >= 2 || parsed.realm !== 'thien-thoi' || tabOverride !== null;
      return {
        profile: parsed.profile,
        hasCast,
        primaryTab: resolved.primaryTab,
        overviewSubView: resolved.overviewSubView ?? 'bat-mach',
        toolSubTab: resolved.toolSubTab ?? 'hoi-chuyen-gia',
      };
    }
    if (isDemoRequested) {
      return {
        profile: createDemoBirthProfile(),
        hasCast: true,
        primaryTab: resolved.primaryTab,
        overviewSubView: resolved.overviewSubView ?? 'bat-mach',
        toolSubTab: resolved.toolSubTab ?? 'hoi-chuyen-gia',
      };
    }
    const isStandaloneTarget =
      resolved.primaryTab === 'cong-cu' &&
      (resolved.toolSubTab === 'bazi-liuyao' ||
        resolved.toolSubTab === 'chon-ngay' ||
        resolved.toolSubTab === 'ky-mon' ||
        resolved.toolSubTab === 'hop-ban');
    if (tabOverride || isStep2 || isStandaloneTarget) {
      const saved = loadSavedProfiles();
      const hasSaved = saved.length > 0;
      const fallbackProfile: BirthProfileState = hasSaved
        ? saved[0]!
        : createBlankBirthProfile();
      return {
        profile: fallbackProfile,
        hasCast: hasSaved || isStandaloneTarget,
        primaryTab: resolved.primaryTab,
        overviewSubView: resolved.overviewSubView ?? 'bat-mach',
        toolSubTab: resolved.toolSubTab ?? 'hoi-chuyen-gia',
      };
    }
  }
  return {
    profile: createBlankBirthProfile(),
    hasCast: false,
    primaryTab: 'tong-quan',
    overviewSubView: 'bat-mach',
    toolSubTab: 'hoi-chuyen-gia',
  };
}

export function buildFeedbackChartContext(
  hasCast: boolean,
  hasRealBirthDate: boolean,
  profile: BirthProfileState,
  bundle: import('../types/viewModels').WebFullBundle | null,
): import('../components/FeedbackWidget').FeedbackChartContext | null {
  if (!hasCast || !bundle || !hasRealBirthDate) return null;
  return {
    timeMode: profile.timeMode ?? 'civil',
    activeSilo: profile.activeSilo,
    calendarMode: profile.calendarMode,
    leapMonthPolicy: profile.leapMonthPolicy,
  };
}
