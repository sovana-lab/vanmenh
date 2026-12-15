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
  const [dateError, setDateError] = useState<string | null>(null);
  const [activeLeapInfo, setActiveLeapInfo] = useState<LunarYearLeapInfo | null>(null);
  const [isConvertingCalendar, setIsConvertingCalendar] = useState(false);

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

  useEffect(() => {
    const nextLeap = Boolean(profile.lunarIsLeapMonth);
    const leapChanged = prevSyncedLeapRef.current !== nextLeap;
    const idChangedToExternal =
      prevProfileIdRef.current !== profile.id && profile.id !== 'custom';
    const birthDateChanged = prevHasBirthDateRef.current !== hasBirthDate;
    prevSyncedLeapRef.current = nextLeap;
    prevProfileIdRef.current = profile.id;
    prevHasBirthDateRef.current = hasBirthDate;

    if (!hasBirthDate) {
      if (birthDateChanged || idChangedToExternal) {
        setLeapDraft(false);
      }
      return;
    }
    if (leapChanged || idChangedToExternal || birthDateChanged) {
      setLeapDraft(nextLeap);
    }
  }, [hasBirthDate, profile.lunarIsLeapMonth, profile.id]);

  useEffect(() => {
    if (!hasBirthDate) {
      setDayDraft('');
      setMonthDraft('');
      setYearDraft('');
      setDateError(null);
      return;
    }
    if (profile.inputCalendarType !== 'lunar') {
      setDayDraft(String(profile.day));
      setMonthDraft(String(profile.month));
      setYearDraft(String(profile.year));
      setDateError(null);
    }
  }, [hasBirthDate, profile.inputCalendarType, profile.day, profile.month, profile.year]);

  useEffect(() => {
    if (hasBirthDate && profile.inputCalendarType === 'lunar') {
      setDayDraft(String(profile.lunarDay));
      setMonthDraft(String(profile.lunarMonth));
      setYearDraft(String(profile.lunarYear));
      setDateError(null);
    }
  }, [hasBirthDate, profile.inputCalendarType, profile.lunarDay, profile.lunarMonth, profile.lunarYear]);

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

  useEffect(() => {
    if (!isLunar || yearDraft.length !== 4 || !Number.isInteger(parsedLunarYear)) {
      leapAbortRef.current?.abort();
      leapSeqRef.current += 1;
      setActiveLeapInfo(null);
      return;
    }
    if (parsedLunarYear < 1900 || parsedLunarYear > 2100) {
      leapAbortRef.current?.abort();
      leapSeqRef.current += 1;
      setActiveLeapInfo(null);
      return;
    }
    setActiveLeapInfo((prev) => (prev && prev.lunarYear === parsedLunarYear ? prev : null));
    const probeMonth =
      Number.isInteger(parsedLunarMonth) && parsedLunarMonth >= 1 && parsedLunarMonth <= 12
        ? parsedLunarMonth
        : 1;

    leapAbortRef.current?.abort();
    const controller = new AbortController();
    leapAbortRef.current = controller;
    const seq = ++leapSeqRef.current;

    void convertCalendar(
      {
        mode: 'lunar-to-solar',
        year: parsedLunarYear,
        month: probeMonth,
        day: 1,
        isLeapMonth: false,
        calendarMode: profile.calendarMode,
        leapMonthPolicy: profile.leapMonthPolicy,
        location: profile.birthLocation.trim() || 'Hà Nội',
      },
      controller.signal,
    )
      .then((res) => {
        if (seq !== leapSeqRef.current || controller.signal.aborted) return;
        setActiveLeapInfo(res.leapInfo);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (seq !== leapSeqRef.current) return;
        setActiveLeapInfo(null);
      });
  }, [
    isLunar,
    yearDraft.length,
    parsedLunarYear,
    parsedLunarMonth,
    profile.calendarMode,
    profile.leapMonthPolicy,
    profile.birthLocation,
  ]);

  const matchedLeapInfo =
    isLunar && activeLeapInfo && activeLeapInfo.lunarYear === parsedLunarYear
      ? activeLeapInfo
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
    setIsConvertingCalendar(true);

    void convertCalendar(
      {
        mode: 'solar-to-lunar',
        year: y,
        month: m,
        day: d,
        calendarMode: profile.calendarMode,
        leapMonthPolicy: profile.leapMonthPolicy,
        location: profile.birthLocation.trim() || 'Hà Nội',
      },
      controller.signal,
    )
      .then((res) => {
        if (seq !== calendarSeqRef.current || controller.signal.aborted) return;
        setActiveLeapInfo(res.leapInfo);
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
  ): boolean {
    if (dStr === '' || mStr === '' || yStr.length < 4) {
      cancelPendingCalendarConvert();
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
      setDateError('Năm Âm lịch hỗ trợ tra cứu trong khoảng 1900–2100.');
      return false;
    }
    if (!Number.isInteger(lm) || lm < 1 || lm > 12) {
      cancelPendingCalendarConvert();
      setDateError('Tháng Âm lịch hợp lệ phải từ 1 đến 12.');
      return false;
    }
    if (!Number.isInteger(ld) || ld < 1 || ld > 30) {
      cancelPendingCalendarConvert();
      setDateError('Ngày Âm lịch hợp lệ phải từ 1 đến 30.');
      return false;
    }

    const effectiveWantLeap =
      activeLeapInfo && activeLeapInfo.lunarYear === ly
        ? activeLeapInfo.leapMonth === lm
          ? wantLeap
          : false
        : wantLeap;

    calendarAbortRef.current?.abort();
    pendingSubmitTargetRef.current = null;
    const controller = new AbortController();
    calendarAbortRef.current = controller;
    const seq = ++calendarSeqRef.current;
    setIsConvertingCalendar(true);

    void convertCalendar(
      {
        mode: 'lunar-to-solar',
        year: ly,
        month: lm,
        day: ld,
        isLeapMonth: effectiveWantLeap,
        calendarMode: calMode,
        leapMonthPolicy: profile.leapMonthPolicy,
        location: loc.trim() || 'Hà Nội',
      },
      controller.signal,
    )
      .then((res) => {
        if (seq !== calendarSeqRef.current || controller.signal.aborted) return;
        setActiveLeapInfo(res.leapInfo);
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
        pendingSubmitTargetRef.current = null;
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

  function handleCalendarSwitch(target: InputCalendarType) {
    if (target === profile.inputCalendarType) return;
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
      pendingSubmitTargetRef.current = null;
      const controller = new AbortController();
      calendarAbortRef.current = controller;
      const seq = ++calendarSeqRef.current;
      setIsConvertingCalendar(true);
      setDateError(null);
      onUpdateProfile({ inputCalendarType: 'lunar' });

      void convertCalendar(
        {
          mode: 'solar-to-lunar',
          year: profile.year,
          month: profile.month,
          day: profile.day,
          calendarMode: profile.calendarMode,
          leapMonthPolicy: profile.leapMonthPolicy,
          location: profile.birthLocation.trim() || 'Hà Nội',
        },
        controller.signal,
      )
        .then((res) => {
          if (seq !== calendarSeqRef.current || controller.signal.aborted) return;
          setActiveLeapInfo(res.leapInfo);
          setDayDraft(String(res.lunar.lunarDay));
          setMonthDraft(String(res.lunar.lunarMonth));
          setYearDraft(String(res.lunar.lunarYear));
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

  function handleDayChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setDayDraft(next);
    if (isLunar) {
      validateAndCommitLunar(next, monthDraft, yearDraft, leapDraft);
    } else {
      validateAndCommitSolar(next, monthDraft, yearDraft);
    }
  }

  function handleDatePaste(rawText: string): boolean {
    const trimmed = rawText.trim();
    const ymd = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/.exec(trimmed);
    const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(trimmed);
    if (!ymd && !dmy) return false;

    const d = ymd ? String(Number(ymd[3])) : String(Number(dmy![1]));
    const m = ymd ? String(Number(ymd[2])) : String(Number(dmy![2]));
    const y = ymd ? ymd[1]! : dmy![3]!;
    setDayDraft(d);
    setMonthDraft(m);
    setYearDraft(y);
    if (isLunar) {
      const ly = Number(y);
      const lm = Number(m);
      const nextLeap =
        activeLeapInfo &&
        activeLeapInfo.lunarYear === ly &&
        Number.isInteger(lm) &&
        activeLeapInfo.leapMonth === lm
          ? leapDraft
          : false;
      if (nextLeap !== leapDraft) {
        setLeapDraft(nextLeap);
      }
      validateAndCommitLunar(d, m, y, nextLeap);
    } else {
      validateAndCommitSolar(d, m, y);
    }
    return true;
  }

  function handleMonthChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setMonthDraft(next);
    if (isLunar) {
      const ly = Number(yearDraft);
      const lm = Number(next);
      const nextLeap =
        activeLeapInfo &&
        yearDraft.length === 4 &&
        activeLeapInfo.lunarYear === ly &&
        Number.isInteger(lm) &&
        activeLeapInfo.leapMonth === lm
          ? leapDraft
          : false;
      if (nextLeap !== leapDraft) {
        setLeapDraft(nextLeap);
      }
      validateAndCommitLunar(dayDraft, next, yearDraft, nextLeap);
    } else {
      validateAndCommitSolar(dayDraft, next, yearDraft);
    }
  }

  function handleYearChange(raw: string) {
    const next = digitsOnly(raw, 4);
    setYearDraft(next);
    if (isLunar) {
      const lm = Number(monthDraft);
      const nextLeap =
        activeLeapInfo &&
        String(activeLeapInfo.lunarYear) === next &&
        Number.isInteger(lm) &&
        activeLeapInfo.leapMonth === lm
          ? leapDraft
          : false;
      if (nextLeap !== leapDraft) {
        setLeapDraft(nextLeap);
      }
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
    let dStr = dayDraft;
    let mStr = monthDraft;
    let yStr = yearDraft;

    if (field === 'year') {
      if (yStr === '') {
        if (hasBirthDate) {
          yStr = String(isLunar ? profile.lunarYear : profile.year);
          setYearDraft(yStr);
        }
      } else if (yStr.length === 4) {
        const yNum = Number(yStr);
        if (yNum < 1900 || yNum > 2100) {
          const minY = isLunar ? 1899 : 1900;
          const clamped = Math.min(2100, Math.max(minY, yNum));
          yStr = String(clamped);
          setYearDraft(yStr);
        }
      }
    }

    if (field === 'month') {
      if (mStr === '') {
        if (hasBirthDate) {
          mStr = String(isLunar ? profile.lunarMonth : profile.month);
          setMonthDraft(mStr);
        }
      } else {
        const mNum = Number(mStr);
        if (mNum < 1 || mNum > 12) {
          mStr = String(Math.min(12, Math.max(1, mNum)));
          setMonthDraft(mStr);
        }
      }
    }

    if (field === 'day') {
      if (dStr === '') {
        if (hasBirthDate) {
          dStr = String(isLunar ? profile.lunarDay : profile.day);
          setDayDraft(dStr);
        }
      } else {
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
    }

    if (isLunar) {
      validateAndCommitLunar(dStr, mStr, yStr, leapDraft);
    } else {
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
    if (dateError) return;
    if (profile.hourCertaintyMode === 'EXACT_TIME' && (!hasBirthTime || !hourDraft || !minuteDraft ||
      Number(hourDraft) > 23 || Number(minuteDraft) > 59)) {
      setTimeError('Hãy nhập đủ giờ và phút, hoặc chọn Khoảng buổi hay Chưa rõ giờ.');
      document.getElementById(!hourDraft || Number(hourDraft) > 23 ? 'vm-hour' : 'vm-minute')?.focus();
      return;
    }
    if (isLunar && isConvertingCalendar) {
      pendingSubmitTargetRef.current = target;
      return;
    }
    if (!hasBirthDate) {
      const ok = isLunar
        ? validateAndCommitLunar(dayDraft, monthDraft, yearDraft, leapDraft)
        : validateAndCommitSolar(dayDraft, monthDraft, yearDraft);
      if (!ok) {
        setDateError('Vui lòng nhập đầy đủ ngày, tháng và năm sinh của bạn.');
        const targetId =
          dayDraft === '' ? 'vm-day' : monthDraft === '' ? 'vm-month' : 'vm-year';
        document.getElementById(targetId)?.focus();
        return;
      }
      if (isLunar) {
        pendingSubmitTargetRef.current = target;
        return;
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
    if (dateError) return;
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
