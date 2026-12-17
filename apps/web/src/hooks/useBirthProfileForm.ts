import { useEffect, useRef, useState } from 'react';
import { ApiClientError, convertCalendar } from '../lib/apiClient';
import { getCivilMonthDays } from '../lib/constants';
import { sacredAudio } from '../lib/sacredAudio';
import { DEMO_PRESETS, type BirthProfileState, type InputCalendarType } from '../lib/urlState';
import {
  getSolarTermNote,
  getVietnameseLunarFestivalNote,
  getVnCnCalendarDivergenceNote,
} from '../lib/vietnameseCalendarNotes';
import type {
  BirthTimeCertaintyMode,
  BirthTimeWindow,
  CalendarMode,
  LeapMonthPolicy,
  LunarYearLeapInfo,
  WebTemporalViewModel,
} from '../types/viewModels';

export const TIME_WINDOW_CHIPS: readonly {
  id: BirthTimeWindow;
  label: string;
  range: string;
  repHour: number;
  repMinute: number;
}[] = [
  { id: 'SANG', label: 'Sáng', range: '05h–11h', repHour: 8, repMinute: 0 },
  { id: 'TRUA', label: 'Trưa', range: '11h–14h', repHour: 12, repMinute: 0 },
  { id: 'CHIEU', label: 'Chiều', range: '13h–18h', repHour: 15, repMinute: 0 },
  { id: 'TOI', label: 'Tối', range: '18h–22h', repHour: 20, repMinute: 0 },
  { id: 'DEM', label: 'Đêm', range: '22h–05h', repHour: 1, repMinute: 0 },
];

export const CERTAINTY_MODES: readonly { id: BirthTimeCertaintyMode; label: string }[] = [
  { id: 'EXACT_TIME', label: 'Giờ chính xác' },
  { id: 'TIME_WINDOW', label: 'Khoảng buổi' },
  { id: 'UNKNOWN', label: 'Hoàn toàn không nhớ giờ sinh' },
];

export const SHICHEN_QUICK_OPTIONS: readonly {
  id: string;
  label: string;
  repHour: number;
  repMinute: number;
  matchHours: readonly number[];
}[] = [
  { id: 'ty-som', label: 'Giờ Tý Sớm (00:00–00:59)', repHour: 0, repMinute: 30, matchHours: [0] },
  { id: 'suu', label: 'Giờ Sửu (01:00–02:59)', repHour: 2, repMinute: 0, matchHours: [1, 2] },
  { id: 'dan', label: 'Giờ Dần (03:00–04:59)', repHour: 4, repMinute: 0, matchHours: [3, 4] },
  { id: 'mao', label: 'Giờ Mão (05:00–06:59)', repHour: 6, repMinute: 0, matchHours: [5, 6] },
  { id: 'thin', label: 'Giờ Thìn (07:00–08:59)', repHour: 8, repMinute: 0, matchHours: [7, 8] },
  { id: 'ty', label: 'Giờ Tỵ (09:00–10:59)', repHour: 10, repMinute: 0, matchHours: [9, 10] },
  { id: 'ngo', label: 'Giờ Ngọ (11:00–12:59)', repHour: 12, repMinute: 0, matchHours: [11, 12] },
  { id: 'mui', label: 'Giờ Mùi (13:00–14:59)', repHour: 14, repMinute: 0, matchHours: [13, 14] },
  { id: 'than', label: 'Giờ Thân (15:00–16:59)', repHour: 16, repMinute: 0, matchHours: [15, 16] },
  { id: 'dau', label: 'Giờ Dậu (17:00–18:59)', repHour: 18, repMinute: 0, matchHours: [17, 18] },
  { id: 'tuat', label: 'Giờ Tuất (19:00–20:59)', repHour: 20, repMinute: 0, matchHours: [19, 20] },
  { id: 'hoi', label: 'Giờ Hợi (21:00–22:59)', repHour: 22, repMinute: 0, matchHours: [21, 22] },
  { id: 'ty-muon', label: 'Giờ Tý Muộn (23:00–23:59)', repHour: 23, repMinute: 30, matchHours: [23] },
];

export function digitsOnly(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatLunarShortVi(lunar: {
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  isLeapMonth: boolean;
}): string {
  return `${lunar.lunarDay}/${lunar.lunarMonth}${lunar.isLeapMonth ? ' Nhuận' : ''}/${lunar.lunarYear}`;
}

function normalizeBirthLocation(loc: string): string {
  return loc.trim() || 'Hà Nội';
}

function buildLunarCommitKey(
  day: number,
  month: number,
  year: number,
  effectiveWantLeap: boolean,
  calendarMode: CalendarMode,
  leapMonthPolicy: LeapMonthPolicy,
  location: string,
): string {
  return `${year}-${month}-${day}-${effectiveWantLeap ? '1' : '0'}-${calendarMode}-${leapMonthPolicy}-${normalizeBirthLocation(location)}`;
}

function buildLeapCacheKey(
  lunarYear: number,
  calendarMode: CalendarMode,
  location: string,
): string {
  return `${lunarYear}:${calendarMode}:${normalizeBirthLocation(location)}`;
}

export interface UseBirthProfileFormOptions {
  profile: BirthProfileState;
  temporal: WebTemporalViewModel | null;
  isLunarDivergentVnCn: boolean;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
  onSealChargeChange?: (progress: number) => void;
}

export function useBirthProfileForm({
  profile,
  temporal,
  isLunarDivergentVnCn,
  onUpdateProfile,
  onProceedStep2,
  onSkipToStep3,
  onSealChargeChange,
}: UseBirthProfileFormOptions) {
  const isLunar = profile.inputCalendarType === 'lunar';
  const hasBirthDate = profile.hasBirthDate !== false;
  const hasBirthTime = profile.hasBirthTime !== false;
  const normalizedLocation = normalizeBirthLocation(profile.birthLocation);

  const [timeError, setTimeError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [openCalendarNote, setOpenCalendarNote] = useState<
    'festival' | 'solarTerm' | 'divergence' | null
  >(null);
  const calendarPanelRef = useRef<HTMLDivElement | null>(null);
  const festivalBtnRef = useRef<HTMLButtonElement | null>(null);
  const solarTermBtnRef = useRef<HTMLButtonElement | null>(null);
  const divergenceBtnRef = useRef<HTMLButtonElement | null>(null);
  const [sealHoldPct, setSealHoldPct] = useState(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartMsRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);
  const nativeDatePickerRef = useRef<HTMLInputElement | null>(null);
  const calendarAbortRef = useRef<AbortController | null>(null);
  const calendarSeqRef = useRef(0);
  const pendingSubmitTargetRef = useRef<2 | 3 | null>(null);
  const latestSubmitHandlersRef = useRef({ onProceedStep2, onSkipToStep3 });
  latestSubmitHandlersRef.current = { onProceedStep2, onSkipToStep3 };
  const leapAbortRef = useRef<AbortController | null>(null);
  const leapSeqRef = useRef(0);
  const isEditingDateRef = useRef(false);
  const leapInfoCacheRef = useRef<Map<string, LunarYearLeapInfo>>(new Map());
  const lastKnownLeapYearRef = useRef<number | null>(
    hasBirthDate && isLunar ? profile.lunarYear : null,
  );
  const inFlightLeapKeyRef = useRef<string | null>(null);
  const inFlightLeapOwnerRef = useRef<'probe' | 'convert' | null>(null);
  const inFlightLunarKeyRef = useRef<string | null>(null);
  const lastCommittedLunarKeyRef = useRef<string | null>(
    hasBirthDate && isLunar
      ? buildLunarCommitKey(
          profile.lunarDay,
          profile.lunarMonth,
          profile.lunarYear,
          Boolean(profile.lunarIsLeapMonth),
          profile.calendarMode,
          profile.leapMonthPolicy,
          normalizedLocation,
        )
      : null,
  );

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
      calendarAbortRef.current?.abort();
      leapAbortRef.current?.abort();
      sacredAudio.stopCharge();
    };
  }, []);

  const [dayDraft, setDayDraft] = useState(() =>
    hasBirthDate ? String(isLunar ? profile.lunarDay : profile.day) : '',
  );
  const [monthDraft, setMonthDraft] = useState(() =>
    hasBirthDate ? String(isLunar ? profile.lunarMonth : profile.month) : '',
  );
  const [yearDraft, setYearDraft] = useState(() =>
    hasBirthDate ? String(isLunar ? profile.lunarYear : profile.year) : '',
  );
  const [hourDraft, setHourDraft] = useState(() => (hasBirthTime ? String(profile.hour) : ''));
  const [minuteDraft, setMinuteDraft] = useState(() => (hasBirthTime ? String(profile.minute) : ''));
  const [leapDraft, setLeapDraft] = useState(() =>
    hasBirthDate ? Boolean(profile.lunarIsLeapMonth) : false,
  );
  const leapDraftRef = useRef(leapDraft);
  leapDraftRef.current = leapDraft;
  const [dateError, setDateError] = useState<string | null>(null);
  const [activeLeapInfo, setActiveLeapInfo] = useState<LunarYearLeapInfo | null>(null);
  const [isConvertingCalendar, setIsConvertingCalendar] = useState(false);
  const isDateDraftComplete =
    dayDraft.trim() !== '' && monthDraft.trim() !== '' && yearDraft.trim().length === 4;
  const latestDraftsRef = useRef({
    dayDraft,
    monthDraft,
    yearDraft,
    leapDraft,
    isDateDraftComplete,
    dateError,
  });
  latestDraftsRef.current = {
    dayDraft,
    monthDraft,
    yearDraft,
    leapDraft,
    isDateDraftComplete,
    dateError,
  };
  const latestLeapPolicyRef = useRef(profile.leapMonthPolicy);
  latestLeapPolicyRef.current = profile.leapMonthPolicy;

  const calendarNoteResetKey = temporal
    ? [
        temporal.lunarActive.lunarYear,
        temporal.lunarActive.lunarMonth,
        temporal.lunarActive.lunarDay,
        temporal.lunarActive.isLeapMonth ? '1' : '0',
        temporal.lunarActive.calendarMode,
        temporal.solarTerm.termNameVi,
        temporal.lunarVn.lunarYear,
        temporal.lunarVn.lunarMonth,
        temporal.lunarVn.lunarDay,
        temporal.lunarVn.isLeapMonth ? '1' : '0',
        temporal.lunarCn.lunarYear,
        temporal.lunarCn.lunarMonth,
        temporal.lunarCn.lunarDay,
        temporal.lunarCn.isLeapMonth ? '1' : '0',
      ].join(':')
    : `${profile.year}-${profile.month}-${profile.day}-${profile.inputCalendarType}`;

  useEffect(() => {
    setOpenCalendarNote(null);
  }, [calendarNoteResetKey]);

  useEffect(() => {
    if (!openCalendarNote) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const shouldRestoreFocus = calendarPanelRef.current?.contains(document.activeElement) ?? false;
      const activeKind = openCalendarNote;
      setOpenCalendarNote(null);
      if (shouldRestoreFocus) {
        const btn =
          activeKind === 'festival'
            ? festivalBtnRef.current
            : activeKind === 'solarTerm'
              ? solarTermBtnRef.current
              : divergenceBtnRef.current;
        btn?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openCalendarNote]);

  const prevSyncedLeapRef = useRef(Boolean(profile.lunarIsLeapMonth));
  const prevProfileIdRef = useRef(profile.id);
  const prevHasBirthDateRef = useRef(hasBirthDate);
  const prevInputCalTypeRef = useRef(profile.inputCalendarType);
  const prevSyncedSolarRef = useRef({ day: profile.day, month: profile.month, year: profile.year });
  const prevSyncedLunarRef = useRef({
    lunarDay: profile.lunarDay,
    lunarMonth: profile.lunarMonth,
    lunarYear: profile.lunarYear,
  });

  useEffect(() => {
    const nextLeap = Boolean(profile.lunarIsLeapMonth);
    const leapChanged = prevSyncedLeapRef.current !== nextLeap;
    const idChangedToExternal =
      prevProfileIdRef.current !== profile.id && profile.id !== 'custom';
    const birthDateChanged = prevHasBirthDateRef.current !== hasBirthDate;
    const calendarTypeChanged = prevInputCalTypeRef.current !== profile.inputCalendarType;
    const solarDateChanged =
      prevSyncedSolarRef.current.day !== profile.day ||
      prevSyncedSolarRef.current.month !== profile.month ||
      prevSyncedSolarRef.current.year !== profile.year;
    const lunarDateChanged =
      prevSyncedLunarRef.current.lunarDay !== profile.lunarDay ||
      prevSyncedLunarRef.current.lunarMonth !== profile.lunarMonth ||
      prevSyncedLunarRef.current.lunarYear !== profile.lunarYear;

    prevSyncedLeapRef.current = nextLeap;
    prevProfileIdRef.current = profile.id;
    prevHasBirthDateRef.current = hasBirthDate;
    prevInputCalTypeRef.current = profile.inputCalendarType;
    prevSyncedSolarRef.current = { day: profile.day, month: profile.month, year: profile.year };
    prevSyncedLunarRef.current = {
      lunarDay: profile.lunarDay,
      lunarMonth: profile.lunarMonth,
      lunarYear: profile.lunarYear,
    };

    if (!hasBirthDate) {
      if (birthDateChanged || idChangedToExternal) {
        isEditingDateRef.current = false;
        setDayDraft('');
        setMonthDraft('');
        setYearDraft('');
        leapDraftRef.current = false;
        setLeapDraft(false);
        setDateError(null);
        lastCommittedLunarKeyRef.current = null;
        lastKnownLeapYearRef.current = null;
      }
      return;
    }

    if (leapChanged || idChangedToExternal || birthDateChanged) {
      leapDraftRef.current = nextLeap;
      setLeapDraft(nextLeap);
    }

    const forceExternalSync = idChangedToExternal || calendarTypeChanged;

    if (profile.inputCalendarType !== 'lunar') {
      if (forceExternalSync) {
        isEditingDateRef.current = false;
        setDayDraft(String(profile.day));
        setMonthDraft(String(profile.month));
        setYearDraft(String(profile.year));
        setDateError(null);
        lastCommittedLunarKeyRef.current = null;
      } else if ((birthDateChanged || solarDateChanged) && !isEditingDateRef.current) {
        const cur = latestDraftsRef.current;
        const alreadySame =
          cur.dayDraft !== '' &&
          cur.monthDraft !== '' &&
          cur.yearDraft.length === 4 &&
          Number(cur.dayDraft) === profile.day &&
          Number(cur.monthDraft) === profile.month &&
          Number(cur.yearDraft) === profile.year;
        if (!alreadySame) {
          setDayDraft(String(profile.day));
          setMonthDraft(String(profile.month));
          setYearDraft(String(profile.year));
          setDateError(null);
        }
      }
      return;
    }

    if (inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR') {
      return;
    }

    if (forceExternalSync) {
      isEditingDateRef.current = false;
      setDayDraft(String(profile.lunarDay));
      setMonthDraft(String(profile.lunarMonth));
      setYearDraft(String(profile.lunarYear));
      setDateError(null);
      lastKnownLeapYearRef.current = profile.lunarYear;
      lastCommittedLunarKeyRef.current = buildLunarCommitKey(
        profile.lunarDay,
        profile.lunarMonth,
        profile.lunarYear,
        nextLeap,
        profile.calendarMode,
        profile.leapMonthPolicy,
        normalizedLocation,
      );
    } else if ((birthDateChanged || lunarDateChanged) && !isEditingDateRef.current) {
      // Preserve leading-zero formatting (e.g. "08"/"05") when numeric values already match committed profile.
      const cur = latestDraftsRef.current;
      const alreadySame =
        cur.dayDraft !== '' &&
        cur.monthDraft !== '' &&
        cur.yearDraft.length === 4 &&
        Number(cur.dayDraft) === profile.lunarDay &&
        Number(cur.monthDraft) === profile.lunarMonth &&
        Number(cur.yearDraft) === profile.lunarYear;
      if (!alreadySame) {
        setDayDraft(String(profile.lunarDay));
        setMonthDraft(String(profile.lunarMonth));
        setYearDraft(String(profile.lunarYear));
        setDateError(null);
      }
    }
  }, [
    hasBirthDate,
    profile.id,
    profile.inputCalendarType,
    profile.day,
    profile.month,
    profile.year,
    profile.lunarDay,
    profile.lunarMonth,
    profile.lunarYear,
    profile.lunarIsLeapMonth,
    profile.calendarMode,
    profile.leapMonthPolicy,
    normalizedLocation,
  ]);

  // Keep partially typed values until both parts form a real clock.
  const editingTime = useRef(false);
  useEffect(() => {
    if (editingTime.current && profile.hourCertaintyMode === 'EXACT_TIME') return;
    setTimeError(null);
    if (!hasBirthTime || profile.hourCertaintyMode !== 'EXACT_TIME') {
      setHourDraft('');
      setMinuteDraft('');
      return;
    }
    setHourDraft(String(profile.hour));
    setMinuteDraft(String(profile.minute));
  }, [hasBirthTime, profile.hour, profile.minute, profile.hourCertaintyMode, profile.birthTimeWindow]);

  const parsedLunarYear = Number(yearDraft);
  const parsedLunarMonth = Number(monthDraft);
  const leapTargetYear =
    isLunar &&
    yearDraft.length === 4 &&
    Number.isInteger(parsedLunarYear) &&
    parsedLunarYear >= 1900 &&
    parsedLunarYear <= 2100
      ? parsedLunarYear
      : null;

  function resolveEffectiveWantLeap(
    ly: number,
    lm: number,
    wantLeap: boolean,
    calMode: CalendarMode,
    loc: string,
  ): { effectiveWantLeap: boolean; shouldClearLeapDraft: boolean; needsUpgradeCheck: boolean } {
    if (!Number.isInteger(ly) || ly < 1900 || ly > 2100 || !Number.isInteger(lm) || lm < 1 || lm > 12) {
      return { effectiveWantLeap: false, shouldClearLeapDraft: false, needsUpgradeCheck: false };
    }
    const cached = leapInfoCacheRef.current.get(buildLeapCacheKey(ly, calMode, loc));
    if (cached) {
      if (cached.leapMonth === lm) {
        return { effectiveWantLeap: wantLeap, shouldClearLeapDraft: false, needsUpgradeCheck: false };
      }
      return { effectiveWantLeap: false, shouldClearLeapDraft: wantLeap, needsUpgradeCheck: false };
    }
    if (!wantLeap) {
      return { effectiveWantLeap: false, shouldClearLeapDraft: false, needsUpgradeCheck: false };
    }
    // Switching to a different uncached 4-digit year probes isLeapMonth=false first to avoid spurious 400s.
    if (lastKnownLeapYearRef.current !== ly) {
      return { effectiveWantLeap: false, shouldClearLeapDraft: false, needsUpgradeCheck: true };
    }
    return { effectiveWantLeap: true, shouldClearLeapDraft: false, needsUpgradeCheck: false };
  }

  function syncLeapDraftWithInfo(info: LunarYearLeapInfo) {
    const mStr = latestDraftsRef.current.monthDraft;
    const lm = Number(mStr);
    if (
      mStr !== '' &&
      Number.isInteger(lm) &&
      lm >= 1 &&
      lm <= 12 &&
      info.leapMonth !== lm &&
      leapDraftRef.current
    ) {
      leapDraftRef.current = false;
      setLeapDraft(false);
    }
  }

  function resolveNextLeapForDraft(yStr: string, mStr: string): boolean {
    const ly = Number(yStr);
    const lm = Number(mStr);
    if (
      yStr.length !== 4 ||
      !Number.isInteger(ly) ||
      ly < 1900 ||
      ly > 2100 ||
      mStr === '' ||
      !Number.isInteger(lm) ||
      lm < 1 ||
      lm > 12
    ) {
      return leapDraftRef.current;
    }
    const { shouldClearLeapDraft } = resolveEffectiveWantLeap(
      ly,
      lm,
      leapDraftRef.current,
      profile.calendarMode,
      normalizedLocation,
    );
    if (shouldClearLeapDraft) {
      leapDraftRef.current = false;
      setLeapDraft(false);
      return false;
    }
    return leapDraftRef.current;
  }

  useEffect(() => {
    if (!isLunar || leapTargetYear === null) {
      leapAbortRef.current?.abort();
      leapSeqRef.current += 1;
      if (inFlightLeapOwnerRef.current === 'probe') {
        inFlightLeapKeyRef.current = null;
        inFlightLeapOwnerRef.current = null;
      }
      setActiveLeapInfo(null);
      return;
    }

    if (inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR') {
      return;
    }

    const cacheKey = buildLeapCacheKey(leapTargetYear, profile.calendarMode, normalizedLocation);
    const cached = leapInfoCacheRef.current.get(cacheKey);
    if (cached) {
      lastKnownLeapYearRef.current = cached.lunarYear;
      setActiveLeapInfo(cached);
      syncLeapDraftWithInfo(cached);
      return;
    }

    // Skip redundant day=1 probe if a probe or full convert for the same year/mode/location is already in flight.
    if (inFlightLeapKeyRef.current === cacheKey) {
      return;
    }

    setActiveLeapInfo((prev) => (prev && prev.lunarYear === leapTargetYear ? prev : null));
    const curMonth = Number(latestDraftsRef.current.monthDraft);
    const probeMonth =
      Number.isInteger(curMonth) && curMonth >= 1 && curMonth <= 12 ? curMonth : 1;

    leapAbortRef.current?.abort();
    const controller = new AbortController();
    leapAbortRef.current = controller;
    const seq = ++leapSeqRef.current;
    inFlightLeapKeyRef.current = cacheKey;
    inFlightLeapOwnerRef.current = 'probe';

    void convertCalendar(
      {
        mode: 'lunar-to-solar',
        year: leapTargetYear,
        month: probeMonth,
        day: 1,
        isLeapMonth: false,
        calendarMode: profile.calendarMode,
        leapMonthPolicy: latestLeapPolicyRef.current,
        location: normalizedLocation,
      },
      controller.signal,
    )
      .then((res) => {
        if (seq !== leapSeqRef.current || controller.signal.aborted) return;
        if (res.leapInfo) {
          leapInfoCacheRef.current.set(cacheKey, res.leapInfo);
          lastKnownLeapYearRef.current = res.leapInfo.lunarYear;
          setActiveLeapInfo(res.leapInfo);
          syncLeapDraftWithInfo(res.leapInfo);
        } else {
          setActiveLeapInfo(null);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (seq !== leapSeqRef.current) return;
        setActiveLeapInfo(null);
      })
      .finally(() => {
        if (
          seq === leapSeqRef.current &&
          inFlightLeapOwnerRef.current === 'probe' &&
          inFlightLeapKeyRef.current === cacheKey
        ) {
          inFlightLeapKeyRef.current = null;
          inFlightLeapOwnerRef.current = null;
        }
      });
  }, [isLunar, leapTargetYear, profile.calendarMode, normalizedLocation]);

  const cachedLeapForYear =
    leapTargetYear !== null
      ? leapInfoCacheRef.current.get(
          buildLeapCacheKey(leapTargetYear, profile.calendarMode, normalizedLocation),
        ) ?? null
      : null;

  const matchedLeapInfo =
    leapTargetYear !== null
      ? cachedLeapForYear ??
        (activeLeapInfo && activeLeapInfo.lunarYear === leapTargetYear ? activeLeapInfo : null)
      : null;

  const isLeapCheckboxEnabled = Boolean(
    matchedLeapInfo &&
      Number.isInteger(parsedLunarMonth) &&
      matchedLeapInfo.leapMonth === parsedLunarMonth,
  );

  function cancelPendingCalendarConvert() {
    calendarAbortRef.current?.abort();
    calendarSeqRef.current += 1;
    pendingSubmitTargetRef.current = null;
    inFlightLunarKeyRef.current = null;
    if (inFlightLeapOwnerRef.current === 'convert') {
      inFlightLeapKeyRef.current = null;
      inFlightLeapOwnerRef.current = null;
    }
    setIsConvertingCalendar(false);
  }

  function validateAndCommitSolar(dStr: string, mStr: string, yStr: string): boolean {
    if (dStr === '' || mStr === '' || yStr.length < 4) {
      cancelPendingCalendarConvert();
      if (dStr !== '' && Number(dStr) > 31) {
        setDateError('Ngày trong tháng Dương lịch không thể vượt quá 31.');
      } else if (mStr !== '' && (Number(mStr) < 1 || Number(mStr) > 12)) {
        setDateError('Tháng sinh hợp lệ phải từ 1 đến 12.');
      } else {
        setDateError(null);
      }
      return false;
    }

    const d = Number(dStr);
    const m = Number(mStr);
    const y = Number(yStr);

    if (!Number.isInteger(y) || y < 1900 || y > 2100) {
      cancelPendingCalendarConvert();
      setDateError('Năm sinh Dương lịch hợp lệ phải nằm trong khoảng 1900–2100.');
      return false;
    }
    if (!Number.isInteger(m) || m < 1 || m > 12) {
      cancelPendingCalendarConvert();
      setDateError('Tháng sinh hợp lệ phải từ 1 đến 12.');
      return false;
    }

    const maxDays = getCivilMonthDays(y, m);
    if (!Number.isInteger(d) || d < 1 || d > maxDays) {
      cancelPendingCalendarConvert();
      setDateError(
        `Ngày ${d}/${m}/${y} không tồn tại trong Dương lịch (Tháng ${m}/${y} chỉ có ${maxDays} ngày).`,
      );
      return false;
    }

    setDateError(null);
    sacredAudio.playBronzeDetent();
    onUpdateProfile({
      day: d,
      month: m,
      year: y,
      hasBirthDate: true,
      id: 'custom',
      lockedShichenBranch: null,
    });

    calendarAbortRef.current?.abort();
    const controller = new AbortController();
    calendarAbortRef.current = controller;
    const seq = ++calendarSeqRef.current;
    const reqLoc = normalizedLocation;
    const reqCalMode = profile.calendarMode;
    inFlightLunarKeyRef.current = null;
    setIsConvertingCalendar(true);

    void convertCalendar(
      {
        mode: 'solar-to-lunar',
        year: y,
        month: m,
        day: d,
        calendarMode: reqCalMode,
        leapMonthPolicy: profile.leapMonthPolicy,
        location: reqLoc,
      },
      controller.signal,
    )
      .then((res) => {
        if (seq !== calendarSeqRef.current || controller.signal.aborted) return;
        if (res.leapInfo) {
          leapInfoCacheRef.current.set(
            buildLeapCacheKey(res.lunar.lunarYear, reqCalMode, reqLoc),
            res.leapInfo,
          );
          lastKnownLeapYearRef.current = res.leapInfo.lunarYear;
          setActiveLeapInfo(res.leapInfo);
        }
        onUpdateProfile({
          lunarYear: res.lunar.lunarYear,
          lunarMonth: res.lunar.lunarMonth,
          lunarDay: res.lunar.lunarDay,
          lunarIsLeapMonth: res.lunar.isLeapMonth,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      })
      .finally(() => {
        if (seq === calendarSeqRef.current) {
          setIsConvertingCalendar(false);
        }
      });

    return true;
  }

  function validateAndCommitLunar(
    dStr: string,
    mStr: string,
    yStr: string,
    wantLeap: boolean,
    calMode: CalendarMode = profile.calendarMode,
    loc: string = profile.birthLocation,
    leapPolicy: LeapMonthPolicy = profile.leapMonthPolicy,
  ): boolean {
    if (dStr === '' || mStr === '' || yStr.length < 4) {
      cancelPendingCalendarConvert();
      lastCommittedLunarKeyRef.current = null;
      if (dStr !== '' && Number(dStr) > 30) {
        setDateError('Một tháng Âm lịch có tối đa 30 ngày.');
      } else if (mStr !== '' && (Number(mStr) < 1 || Number(mStr) > 12)) {
        setDateError('Tháng Âm lịch hợp lệ phải từ 1 đến 12.');
      } else {
        setDateError(null);
      }
      return false;
    }

    const ld = Number(dStr);
    const lm = Number(mStr);
    const ly = Number(yStr);

    if (!Number.isInteger(ly) || ly < 1900 || ly > 2100) {
      cancelPendingCalendarConvert();
      lastCommittedLunarKeyRef.current = null;
      setDateError('Năm Âm lịch hỗ trợ tra cứu trong khoảng 1900–2100.');
      return false;
    }
    if (!Number.isInteger(lm) || lm < 1 || lm > 12) {
      cancelPendingCalendarConvert();
      lastCommittedLunarKeyRef.current = null;
      setDateError('Tháng Âm lịch hợp lệ phải từ 1 đến 12.');
      return false;
    }
    if (!Number.isInteger(ld) || ld < 1 || ld > 30) {
      cancelPendingCalendarConvert();
      lastCommittedLunarKeyRef.current = null;
      setDateError('Ngày Âm lịch hợp lệ phải từ 1 đến 30.');
      return false;
    }

    const reqLoc = normalizeBirthLocation(loc);
    const { effectiveWantLeap, shouldClearLeapDraft, needsUpgradeCheck } =
      resolveEffectiveWantLeap(ly, lm, wantLeap, calMode, reqLoc);
    if (shouldClearLeapDraft && leapDraftRef.current) {
      leapDraftRef.current = false;
      setLeapDraft(false);
    }

    const requestKey = buildLunarCommitKey(
      ld,
      lm,
      ly,
      effectiveWantLeap,
      calMode,
      leapPolicy,
      reqLoc,
    );
    if (inFlightLunarKeyRef.current === requestKey) {
      return true;
    }
    if (
      !needsUpgradeCheck &&
      inFlightLunarKeyRef.current === null &&
      hasBirthDate &&
      !dateError &&
      lastCommittedLunarKeyRef.current === requestKey
    ) {
      return true;
    }

    // Abort any pending day=1 leap probe because this full conversion yields leapInfo directly.
    leapAbortRef.current?.abort();
    leapSeqRef.current += 1;
    calendarAbortRef.current?.abort();
    pendingSubmitTargetRef.current = null;
    lastCommittedLunarKeyRef.current = null;

    const controller = new AbortController();
    calendarAbortRef.current = controller;
    const seq = ++calendarSeqRef.current;
    const leapCacheKey = buildLeapCacheKey(ly, calMode, reqLoc);
    inFlightLunarKeyRef.current = requestKey;
    if (!leapInfoCacheRef.current.has(leapCacheKey)) {
      inFlightLeapKeyRef.current = leapCacheKey;
      inFlightLeapOwnerRef.current = 'convert';
    } else if (inFlightLeapOwnerRef.current === 'probe') {
      inFlightLeapKeyRef.current = null;
      inFlightLeapOwnerRef.current = null;
    }
    setIsConvertingCalendar(true);

    void convertCalendar(
      {
        mode: 'lunar-to-solar',
        year: ly,
        month: lm,
        day: ld,
        isLeapMonth: effectiveWantLeap,
        calendarMode: calMode,
        leapMonthPolicy: leapPolicy,
        location: reqLoc,
      },
      controller.signal,
    )
      .then((res) => {
        if (seq !== calendarSeqRef.current || controller.signal.aborted) return;
        if (inFlightLunarKeyRef.current === requestKey) {
          inFlightLunarKeyRef.current = null;
        }
        if (inFlightLeapOwnerRef.current === 'convert' && inFlightLeapKeyRef.current === leapCacheKey) {
          inFlightLeapKeyRef.current = null;
          inFlightLeapOwnerRef.current = null;
        }
        if (res.leapInfo) {
          leapInfoCacheRef.current.set(leapCacheKey, res.leapInfo);
          lastKnownLeapYearRef.current = res.leapInfo.lunarYear;
          setActiveLeapInfo(res.leapInfo);
          if (res.leapInfo.leapMonth !== lm) {
            if (leapDraftRef.current) {
              leapDraftRef.current = false;
              setLeapDraft(false);
            }
          } else if (needsUpgradeCheck && leapDraftRef.current) {
            const queuedTarget = pendingSubmitTargetRef.current;
            validateAndCommitLunar(dStr, mStr, yStr, true, calMode, loc, leapPolicy);
            pendingSubmitTargetRef.current = queuedTarget;
            return;
          }
        }
        lastCommittedLunarKeyRef.current = buildLunarCommitKey(
          res.lunar.lunarDay,
          res.lunar.lunarMonth,
          res.lunar.lunarYear,
          Boolean(res.lunar.isLeapMonth),
          calMode,
          leapPolicy,
          reqLoc,
        );
        setDateError(null);
        onUpdateProfile({
          inputCalendarType: 'lunar',
          lunarYear: res.lunar.lunarYear,
          lunarMonth: res.lunar.lunarMonth,
          lunarDay: res.lunar.lunarDay,
          lunarIsLeapMonth: res.lunar.isLeapMonth,
          year: res.solar.year,
          month: res.solar.month,
          day: res.solar.day,
          hasBirthDate: true,
          id: 'custom',
          lockedShichenBranch: null,
        });
        const queuedTarget = pendingSubmitTargetRef.current;
        pendingSubmitTargetRef.current = null;
        if (queuedTarget === 3) {
          latestSubmitHandlersRef.current.onSkipToStep3();
        } else if (queuedTarget === 2) {
          latestSubmitHandlersRef.current.onProceedStep2();
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (seq !== calendarSeqRef.current) return;
        if (inFlightLunarKeyRef.current === requestKey) {
          inFlightLunarKeyRef.current = null;
        }
        if (inFlightLeapOwnerRef.current === 'convert' && inFlightLeapKeyRef.current === leapCacheKey) {
          inFlightLeapKeyRef.current = null;
          inFlightLeapOwnerRef.current = null;
        }
        if (
          err instanceof ApiClientError &&
          err.status === 400 &&
          err.code === 'INVALID_LEAP_MONTH' &&
          effectiveWantLeap
        ) {
          leapDraftRef.current = false;
          setLeapDraft(false);
          const queuedTarget = pendingSubmitTargetRef.current;
          validateAndCommitLunar(dStr, mStr, yStr, false, calMode, loc, leapPolicy);
          pendingSubmitTargetRef.current = queuedTarget;
          return;
        }
        pendingSubmitTargetRef.current = null;
        lastCommittedLunarKeyRef.current = null;
        if (err instanceof ApiClientError && err.status === 400) {
          setDateError(err.message);
        } else {
          setDateError(
            `Không thể quy đổi ngày ${ld}/${lm}${effectiveWantLeap ? ' Nhuận' : ''}/${ly} Âm lịch.`,
          );
        }
      })
      .finally(() => {
        if (seq === calendarSeqRef.current) {
          setIsConvertingCalendar(false);
        }
      });

    return true;
  }

  useEffect(() => {
    if (!isLunar || !isDateDraftComplete || dateError) return;
    if (inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR') return;
    const ld = Number(dayDraft);
    const lm = Number(monthDraft);
    const ly = Number(yearDraft);
    if (!Number.isInteger(ly) || ly < 1900 || ly > 2100) return;
    if (!Number.isInteger(lm) || lm < 1 || lm > 12) return;
    if (!Number.isInteger(ld) || ld < 1 || ld > 30) return;

    const { effectiveWantLeap } = resolveEffectiveWantLeap(
      ly,
      lm,
      leapDraftRef.current,
      profile.calendarMode,
      normalizedLocation,
    );
    const targetKey = buildLunarCommitKey(
      ld,
      lm,
      ly,
      effectiveWantLeap,
      profile.calendarMode,
      profile.leapMonthPolicy,
      normalizedLocation,
    );
    if (
      inFlightLunarKeyRef.current === targetKey ||
      (hasBirthDate && lastCommittedLunarKeyRef.current === targetKey)
    ) {
      return;
    }

    validateAndCommitLunar(
      dayDraft,
      monthDraft,
      yearDraft,
      leapDraftRef.current,
      profile.calendarMode,
      profile.birthLocation,
      profile.leapMonthPolicy,
    );
    // Re-run only when Lunar conversion parameters change externally or via selects/location.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLunar, profile.calendarMode, profile.leapMonthPolicy, normalizedLocation]);

  function handleCalendarSwitch(target: InputCalendarType) {
    if (target === profile.inputCalendarType) return;
    isEditingDateRef.current = false;
    if (!hasBirthDate && dayDraft === '' && monthDraft === '' && yearDraft === '') {
      setDateError(null);
      onUpdateProfile({ inputCalendarType: target });
      return;
    }
    if (target === 'lunar') {
      if (!hasBirthDate) {
        setDateError(null);
        onUpdateProfile({ inputCalendarType: 'lunar' });
        return;
      }
      calendarAbortRef.current?.abort();
      leapAbortRef.current?.abort();
      leapSeqRef.current += 1;
      pendingSubmitTargetRef.current = null;
      lastCommittedLunarKeyRef.current = null;
      const controller = new AbortController();
      calendarAbortRef.current = controller;
      const seq = ++calendarSeqRef.current;
      const reqLoc = normalizedLocation;
      const reqCalMode = profile.calendarMode;
      const reqLeapPolicy = profile.leapMonthPolicy;
      inFlightLunarKeyRef.current = 'SOLAR_TO_LUNAR';
      setIsConvertingCalendar(true);
      setDateError(null);
      onUpdateProfile({ inputCalendarType: 'lunar' });

      void convertCalendar(
        {
          mode: 'solar-to-lunar',
          year: profile.year,
          month: profile.month,
          day: profile.day,
          calendarMode: reqCalMode,
          leapMonthPolicy: reqLeapPolicy,
          location: reqLoc,
        },
        controller.signal,
      )
        .then((res) => {
          if (seq !== calendarSeqRef.current || controller.signal.aborted) return;
          if (inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR') {
            inFlightLunarKeyRef.current = null;
          }
          if (res.leapInfo) {
            leapInfoCacheRef.current.set(
              buildLeapCacheKey(res.lunar.lunarYear, reqCalMode, reqLoc),
              res.leapInfo,
            );
            lastKnownLeapYearRef.current = res.leapInfo.lunarYear;
            setActiveLeapInfo(res.leapInfo);
          }
          const nextLeap = Boolean(res.lunar.isLeapMonth);
          leapDraftRef.current = nextLeap;
          setLeapDraft(nextLeap);
          setDayDraft(String(res.lunar.lunarDay));
          setMonthDraft(String(res.lunar.lunarMonth));
          setYearDraft(String(res.lunar.lunarYear));
          lastCommittedLunarKeyRef.current = buildLunarCommitKey(
            res.lunar.lunarDay,
            res.lunar.lunarMonth,
            res.lunar.lunarYear,
            nextLeap,
            reqCalMode,
            reqLeapPolicy,
            reqLoc,
          );
          onUpdateProfile({
            inputCalendarType: 'lunar',
            lunarYear: res.lunar.lunarYear,
            lunarMonth: res.lunar.lunarMonth,
            lunarDay: res.lunar.lunarDay,
            lunarIsLeapMonth: res.lunar.isLeapMonth,
          });
          const queuedTarget = pendingSubmitTargetRef.current;
          pendingSubmitTargetRef.current = null;
          if (queuedTarget === 3) {
            latestSubmitHandlersRef.current.onSkipToStep3();
          } else if (queuedTarget === 2) {
            latestSubmitHandlersRef.current.onProceedStep2();
          }
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (seq !== calendarSeqRef.current) return;
          if (inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR') {
            inFlightLunarKeyRef.current = null;
          }
          pendingSubmitTargetRef.current = null;
          setDateError(
            err instanceof ApiClientError && err.message
              ? err.message
              : 'Không thể quy đổi sang Âm lịch lúc này. Vui lòng thử lại.',
          );
          onUpdateProfile({ inputCalendarType: 'solar' });
        })
        .finally(() => {
          if (seq === calendarSeqRef.current) {
            setIsConvertingCalendar(false);
          }
        });
    } else {
      cancelPendingCalendarConvert();
      leapAbortRef.current?.abort();
      leapSeqRef.current += 1;
      inFlightLeapKeyRef.current = null;
      inFlightLeapOwnerRef.current = null;
      lastCommittedLunarKeyRef.current = null;
      setActiveLeapInfo(null);
      if (hasBirthDate) {
        setDayDraft(String(profile.day));
        setMonthDraft(String(profile.month));
        setYearDraft(String(profile.year));
      }
      setDateError(null);
      onUpdateProfile({ inputCalendarType: 'solar' });
    }
  }

  function handleDateFocus() {
    isEditingDateRef.current = true;
  }

  function handleLeapToggle(checked: boolean) {
    leapDraftRef.current = checked;
    setLeapDraft(checked);
    validateAndCommitLunar(dayDraft, monthDraft, yearDraft, checked);
  }

  function handleDayChange(raw: string) {
    isEditingDateRef.current = true;
    const next = digitsOnly(raw, 2);
    setDayDraft(next);
    if (isLunar) {
      validateAndCommitLunar(next, monthDraft, yearDraft, leapDraftRef.current);
    } else {
      validateAndCommitSolar(next, monthDraft, yearDraft);
    }
  }

  function handleDatePaste(rawText: string): boolean {
    const trimmed = rawText.trim();
    const ymd = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/.exec(trimmed);
    const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(trimmed);
    if (!ymd && !dmy) return false;

    isEditingDateRef.current = false;
    const d = ymd ? String(Number(ymd[3])) : String(Number(dmy![1]));
    const m = ymd ? String(Number(ymd[2])) : String(Number(dmy![2]));
    const y = ymd ? ymd[1]! : dmy![3]!;
    setDayDraft(d);
    setMonthDraft(m);
    setYearDraft(y);
    if (isLunar) {
      const nextLeap = resolveNextLeapForDraft(y, m);
      validateAndCommitLunar(d, m, y, nextLeap);
    } else {
      validateAndCommitSolar(d, m, y);
    }
    return true;
  }

  function handleMonthChange(raw: string) {
    isEditingDateRef.current = true;
    const next = digitsOnly(raw, 2);
    setMonthDraft(next);
    if (isLunar) {
      const nextLeap = resolveNextLeapForDraft(yearDraft, next);
      validateAndCommitLunar(dayDraft, next, yearDraft, nextLeap);
    } else {
      validateAndCommitSolar(dayDraft, next, yearDraft);
    }
  }

  function handleYearChange(raw: string) {
    isEditingDateRef.current = true;
    const next = digitsOnly(raw, 4);
    setYearDraft(next);
    if (isLunar) {
      const nextLeap = resolveNextLeapForDraft(next, monthDraft);
      validateAndCommitLunar(dayDraft, monthDraft, next, nextLeap);
    } else {
      validateAndCommitSolar(dayDraft, monthDraft, next);
    }
  }

  function handleDateArrowStep(field: 'day' | 'month' | 'year', delta: 1 | -1) {
    sacredAudio.playBronzeDetent();
    if (field === 'day') {
      const maxD = isLunar ? 30 : 31;
      const cur = Number(dayDraft) || 1;
      const next = String((((cur - 1 + delta) % maxD) + maxD) % maxD + 1);
      handleDayChange(next);
    } else if (field === 'month') {
      const cur = Number(monthDraft) || 1;
      const next = String((((cur - 1 + delta) % 12) + 12) % 12 + 1);
      handleMonthChange(next);
    } else {
      const cur = Number(yearDraft) || 2000;
      const next = String(Math.min(2100, Math.max(1900, cur + delta)));
      handleYearChange(next);
    }
  }

  function handleDateBlur(field: 'day' | 'month' | 'year') {
    isEditingDateRef.current = false;
    let dStr = dayDraft;
    let mStr = monthDraft;
    let yStr = yearDraft;

    if (field === 'year' && yStr !== '' && yStr.length === 4) {
      const yNum = Number(yStr);
      if (yNum < 1900 || yNum > 2100) {
        const clamped = Math.min(2100, Math.max(1900, yNum));
        yStr = String(clamped);
        setYearDraft(yStr);
      }
    }

    if (field === 'month' && mStr !== '') {
      const mNum = Number(mStr);
      if (mNum < 1 || mNum > 12) {
        mStr = String(Math.min(12, Math.max(1, mNum)));
        setMonthDraft(mStr);
      }
    }

    if (field === 'day' && dStr !== '') {
      const dNum = Number(dStr);
      const maxPossible = isLunar ? 30 : 31;
      if (dNum < 1) {
        dStr = '1';
        setDayDraft(dStr);
      } else if (dNum > maxPossible) {
        dStr = String(maxPossible);
        setDayDraft(dStr);
      }
    }

    if (dStr.trim() === '' || mStr.trim() === '' || yStr.trim().length < 4) {
      const wasClamped = dStr !== dayDraft || mStr !== monthDraft || yStr !== yearDraft;
      if (
        wasClamped &&
        (dStr === '' || Number(dStr) <= (isLunar ? 30 : 31)) &&
        (mStr === '' || (Number(mStr) >= 1 && Number(mStr) <= 12))
      ) {
        setDateError(null);
      }
      return;
    }

    if (isLunar) {
      if (inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR') {
        return;
      }
      const ld = Number(dStr);
      const lm = Number(mStr);
      const ly = Number(yStr);
      const { effectiveWantLeap } = resolveEffectiveWantLeap(
        ly,
        lm,
        leapDraftRef.current,
        profile.calendarMode,
        normalizedLocation,
      );
      const blurKey = buildLunarCommitKey(
        ld,
        lm,
        ly,
        effectiveWantLeap,
        profile.calendarMode,
        profile.leapMonthPolicy,
        normalizedLocation,
      );
      if (
        (hasBirthDate && !dateError && lastCommittedLunarKeyRef.current === blurKey) ||
        inFlightLunarKeyRef.current === blurKey
      ) {
        return;
      }
      validateAndCommitLunar(dStr, mStr, yStr, leapDraftRef.current);
    } else {
      if (
        hasBirthDate &&
        !dateError &&
        Number(dStr) === profile.day &&
        Number(mStr) === profile.month &&
        Number(yStr) === profile.year
      ) {
        return;
      }
      validateAndCommitSolar(dStr, mStr, yStr);
    }
  }

  function editClock(h: string, m: string) {
    const valid = !!h && !!m && Number(h) < 24 && Number(m) < 60;
    editingTime.current = !valid;
    setHourDraft(h);
    setMinuteDraft(m);
    setTimeError(null);
    pendingSubmitTargetRef.current = null;
    onUpdateProfile({
      ...(valid ? { hour: Number(h), minute: Number(m) } : {}),
      hasBirthTime: valid, hourOrigin: 'entered', hospitalVerifiedHour: false,
      lockedShichenBranch: null, ...(hasBirthDate ? { id: 'custom' } : {}),
    });
  }

  function handleHourChange(raw: string) {
    editClock(digitsOnly(raw, 2), minuteDraft);
  }

  function handleMinuteChange(raw: string) {
    editClock(hourDraft, digitsOnly(raw, 2));
  }

  function handleClockBlur() {
    if (Number(hourDraft) > 23 || Number(minuteDraft) > 59) {
      setTimeError('Giờ từ 0 đến 23, phút từ 0 đến 59.');
    }
  }

  function handleCertaintyModeChange(mode: BirthTimeCertaintyMode) {
    if (mode === profile.hourCertaintyMode) return;
    editingTime.current = false;
    setTimeError(null);
    pendingSubmitTargetRef.current = null;
    if (mode === 'EXACT_TIME') {
      onUpdateProfile({
        hasBirthTime: false,
        hospitalVerifiedHour: false,
        hourCertaintyMode: 'EXACT_TIME',
        lockedShichenBranch: null,
        ...(hasBirthDate ? { id: 'custom' } : {}),
      });
    } else if (mode === 'TIME_WINDOW') {
      const chip =
        TIME_WINDOW_CHIPS.find((c) => c.id === profile.birthTimeWindow) ?? TIME_WINDOW_CHIPS[0]!;
      onUpdateProfile({
        hourCertaintyMode: 'TIME_WINDOW',
        hasBirthTime: false,
        birthTimeWindow: chip.id,
        hour: chip.repHour,
        minute: chip.repMinute,
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
        ...(hasBirthDate ? { id: 'custom' } : {}),
      });
    } else {
      onUpdateProfile({
        hourCertaintyMode: 'UNKNOWN',
        hasBirthTime: false,
        hour: 12,
        minute: 0,
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
        ...(hasBirthDate ? { id: 'custom' } : {}),
      });
    }
  }

  function handleSelectWindowChip(chip: (typeof TIME_WINDOW_CHIPS)[number]) {
    onUpdateProfile({
      hourCertaintyMode: 'TIME_WINDOW',
      hasBirthTime: false,
      birthTimeWindow: chip.id,
      hour: chip.repHour,
      minute: chip.repMinute,
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      ...(hasBirthDate ? { id: 'custom' } : {}),
    });
  }

  function handleSubmitStep(target: 2 | 3) {
    if (!isDateDraftComplete) {
      if (!dateError) {
        setDateError('Vui lòng nhập đầy đủ ngày, tháng và năm sinh của bạn.');
      }
      const targetId =
        dayDraft.trim() === '' ? 'vm-day' : monthDraft.trim() === '' ? 'vm-month' : 'vm-year';
      document.getElementById(targetId)?.focus();
      return;
    }
    if (dateError) return;
    if (
      profile.hourCertaintyMode === 'EXACT_TIME' &&
      (!hasBirthTime ||
        !hourDraft ||
        !minuteDraft ||
        Number(hourDraft) > 23 ||
        Number(minuteDraft) > 59)
    ) {
      setTimeError('Hãy nhập đủ giờ và phút, hoặc chọn Khoảng buổi hay Chưa rõ giờ.');
      document.getElementById(!hourDraft || Number(hourDraft) > 23 ? 'vm-hour' : 'vm-minute')?.focus();
      return;
    }
    if (isLunar) {
      const ld = Number(dayDraft);
      const lm = Number(monthDraft);
      const ly = Number(yearDraft);
      const { effectiveWantLeap } = resolveEffectiveWantLeap(
        ly,
        lm,
        leapDraftRef.current,
        profile.calendarMode,
        normalizedLocation,
      );
      const currentLunarKey = buildLunarCommitKey(
        ld,
        lm,
        ly,
        effectiveWantLeap,
        profile.calendarMode,
        profile.leapMonthPolicy,
        normalizedLocation,
      );
      if (
        isConvertingCalendar &&
        (inFlightLunarKeyRef.current === currentLunarKey ||
          inFlightLunarKeyRef.current === 'SOLAR_TO_LUNAR')
      ) {
        pendingSubmitTargetRef.current = target;
        return;
      }
      if (!hasBirthDate || lastCommittedLunarKeyRef.current !== currentLunarKey) {
        const ok = validateAndCommitLunar(dayDraft, monthDraft, yearDraft, leapDraftRef.current);
        if (!ok) {
          const targetId =
            !Number.isInteger(ly) || ly < 1900 || ly > 2100
              ? 'vm-year'
              : !Number.isInteger(lm) || lm < 1 || lm > 12
                ? 'vm-month'
                : 'vm-day';
          document.getElementById(targetId)?.focus();
          return;
        }
        pendingSubmitTargetRef.current = target;
        return;
      }
    } else {
      const dNum = Number(dayDraft);
      const mNum = Number(monthDraft);
      const yNum = Number(yearDraft);
      if (!hasBirthDate || dNum !== profile.day || mNum !== profile.month || yNum !== profile.year) {
        const ok = validateAndCommitSolar(dayDraft, monthDraft, yearDraft);
        if (!ok) {
          const targetId =
            !Number.isInteger(yNum) || yNum < 1900 || yNum > 2100
              ? 'vm-year'
              : !Number.isInteger(mNum) || mNum < 1 || mNum > 12
                ? 'vm-month'
                : 'vm-day';
          document.getElementById(targetId)?.focus();
          return;
        }
      }
    }
    if (target === 3) {
      onSkipToStep3();
    } else {
      onProceedStep2();
    }
  }

  function cancelSealHold() {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    holdStartMsRef.current = null;
    setSealHoldPct(0);
    onSealChargeChange?.(0);
    sacredAudio.stopCharge();
  }

  function startSealHold(target: 2 | 3) {
    if (dateError || !isDateDraftComplete) return;
    holdTriggeredRef.current = false;
    holdStartMsRef.current = performance.now();
    sacredAudio.startSealCharge();
    const HOLD_MS = 850;

    const tick = (now: number) => {
      if (holdStartMsRef.current === null) return;
      const pct = Math.min(1, (now - holdStartMsRef.current) / HOLD_MS);
      setSealHoldPct(pct);
      onSealChargeChange?.(pct);
      if (pct >= 1) {
        holdTriggeredRef.current = true;
        holdStartMsRef.current = null;
        setSealHoldPct(0);
        onSealChargeChange?.(0);
        sacredAudio.playSealImpact();
        handleSubmitStep(target);
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };
    holdRafRef.current = window.requestAnimationFrame(tick);
  }

  function handleSealButtonClick(target: 2 | 3) {
    if (holdTriggeredRef.current) {
      holdTriggeredRef.current = false;
      return;
    }
    cancelSealHold();
    sacredAudio.playSealImpact();
    handleSubmitStep(target);
  }

  const isPresetActive = DEMO_PRESETS.some((p) => p.id === profile.id);
  const lonCorrMin = temporal ? (temporal.trueSolarTime.longitudeCorrectionMs / 60_000).toFixed(1) : '0.0';
  const eotMin = temporal ? (temporal.trueSolarTime.eotMs / 60_000).toFixed(1) : '0.0';
  const totalCorrMin = temporal ? (temporal.trueSolarTime.totalCorrectionMs / 60_000).toFixed(1) : '0.0';
  const shichenGapMin = temporal ? Math.round(temporal.trueSolarTime.secondsToShichenBoundary / 60) : 0;
  const termGapMin = temporal ? Math.round(temporal.solarTerm.minSecondsToTermBoundary / 60) : 0;
  const festivalNote = temporal
    ? getVietnameseLunarFestivalNote(
        temporal.lunarActive.lunarMonth,
        temporal.lunarActive.lunarDay,
        temporal.lunarActive.isLeapMonth,
        temporal.lunarActive.monthLengthDays,
      )
    : null;
  const solarTermNote = temporal ? getSolarTermNote(temporal.solarTerm.termNameVi) : null;
  const divergenceNote = temporal
    ? getVnCnCalendarDivergenceNote(temporal.lunarVn, temporal.lunarCn)
    : null;
  const hasVnCnDivergence = Boolean(isLunarDivergentVnCn || divergenceNote);

  return {
    isLunar,
    hasBirthDate,
    hasBirthTime,
    isDateDraftComplete,
    isConvertingCalendar,
    showAdvanced,
    setShowAdvanced,
    openCalendarNote,
    setOpenCalendarNote,
    calendarPanelRef,
    festivalBtnRef,
    solarTermBtnRef,
    divergenceBtnRef,
    sealHoldPct,
    nativeDatePickerRef,
    dayDraft,
    monthDraft,
    yearDraft,
    hourDraft,
    minuteDraft,
    leapDraft,
    setLeapDraft,
    dateError,
    matchedLeapInfo,
    isLeapCheckboxEnabled,
    isPresetActive,
    lonCorrMin,
    eotMin,
    totalCorrMin,
    shichenGapMin,
    termGapMin,
    festivalNote,
    solarTermNote,
    divergenceNote,
    hasVnCnDivergence,
    validateAndCommitLunar,
    handleCalendarSwitch,
    handleDateFocus,
    handleLeapToggle,
    handleDayChange,
    handleMonthChange,
    handleYearChange,
    handleDatePaste,
    handleDateArrowStep,
    handleDateBlur,
    handleHourChange,
    timeError,
    handleHourBlur: handleClockBlur,
    handleMinuteChange,
    handleMinuteBlur: handleClockBlur,
    handleCertaintyModeChange,
    handleSelectWindowChip,
    handleSubmitStep,
    cancelSealHold,
    startSealHold,
    handleSealButtonClick,
    setHourDraft,
    setMinuteDraft,
  };
}
