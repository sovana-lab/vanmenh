import { useEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Compass,
  Info,
  MapPin,
  Stamp,
  X,
} from 'lucide-react';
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
import { LocationAutocomplete } from './LocationAutocomplete';

interface Step1CalibrationProps {
  profile: BirthProfileState;
  temporal: WebTemporalViewModel | null;
  isLunarDivergentVnCn: boolean;
  showScholarlyXRay?: boolean;
  showChartPreview?: boolean;
  inlineNotice?: string | null;
  onToggleChartPreview?: () => void;
  onCloseTray?: () => void;
  onSealChargeChange?: (progress: number) => void;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onSelectPreset: (presetProfile: BirthProfileState) => void;
  onResetBlank?: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
}

const TIME_WINDOW_CHIPS: readonly {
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

const CERTAINTY_MODES: readonly { id: BirthTimeCertaintyMode; label: string }[] = [
  { id: 'EXACT_TIME', label: 'Giờ chính xác' },
  { id: 'TIME_WINDOW', label: 'Khoảng buổi' },
  { id: 'UNKNOWN', label: 'Hoàn toàn không nhớ giờ sinh' },
];

const SHICHEN_QUICK_OPTIONS: readonly {
  id: string;
  label: string;
  repHour: number;
  repMinute: number;
  matchHours: readonly number[];
}[] = [
  { id: 'ty-som', label: 'Giờ Tý Sớm (00:00–00:59)', repHour: 0, repMinute: 15, matchHours: [0] },
  { id: 'suu', label: 'Giờ Sửu (01:00–02:59)', repHour: 1, repMinute: 30, matchHours: [1, 2] },
  { id: 'dan', label: 'Giờ Dần (03:00–04:59)', repHour: 3, repMinute: 30, matchHours: [3, 4] },
  { id: 'mao', label: 'Giờ Mão (05:00–06:59)', repHour: 5, repMinute: 30, matchHours: [5, 6] },
  { id: 'thin', label: 'Giờ Thìn (07:00–08:59)', repHour: 7, repMinute: 30, matchHours: [7, 8] },
  { id: 'ty', label: 'Giờ Tỵ (09:00–10:59)', repHour: 9, repMinute: 30, matchHours: [9, 10] },
  { id: 'ngo', label: 'Giờ Ngọ (11:00–12:59)', repHour: 11, repMinute: 30, matchHours: [11, 12] },
  { id: 'mui', label: 'Giờ Mùi (13:00–14:59)', repHour: 13, repMinute: 30, matchHours: [13, 14] },
  { id: 'than', label: 'Giờ Thân (15:00–16:59)', repHour: 15, repMinute: 30, matchHours: [15, 16] },
  { id: 'dau', label: 'Giờ Dậu (17:00–18:59)', repHour: 17, repMinute: 30, matchHours: [17, 18] },
  { id: 'tuat', label: 'Giờ Tuất (19:00–20:59)', repHour: 19, repMinute: 30, matchHours: [19, 20] },
  { id: 'hoi', label: 'Giờ Hợi (21:00–22:59)', repHour: 21, repMinute: 30, matchHours: [21, 22] },
  { id: 'ty-muon', label: 'Giờ Tý Muộn (23:00–23:59)', repHour: 23, repMinute: 30, matchHours: [23] },
];

function digitsOnly(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatLunarShortVi(lunar: {
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  isLeapMonth: boolean;
}): string {
  return `${lunar.lunarDay}/${lunar.lunarMonth}${lunar.isLeapMonth ? ' Nhuận' : ''}/${lunar.lunarYear}`;
}

export function Step1Calibration({
  profile,
  temporal,
  isLunarDivergentVnCn,
  showScholarlyXRay = false,
  showChartPreview = false,
  inlineNotice = null,
  onToggleChartPreview,
  onCloseTray,
  onSealChargeChange,
  onUpdateProfile,
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
}: Step1CalibrationProps) {
  const isLunar = profile.inputCalendarType === 'lunar';
  const hasBirthDate = profile.hasBirthDate !== false;
  const hasBirthTime = profile.hasBirthTime !== false;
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
  // ponytail: queue submit clicked while lunar->solar fetch is still in flight so high-latency networks never drop clicks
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

  useEffect(() => {
    if (!hasBirthTime) {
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

  function validateAndCommitSolar(
    dStr: string,
    mStr: string,
    yStr: string,
  ): boolean {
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
          pendingSubmitTargetRef.current = null;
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
    // Support YYYY-MM-DD / YYYY/MM/DD or DD/MM/YYYY / DD-MM-YYYY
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
          // Only clamp absurd numbers > 31 (or > 30 lunar); keep 29/30/31 month mismatches un-clamped with inline error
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

  function handleHourChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setHourDraft(next);
    if (next === '') return;
    const h = Number(next);
    if (Number.isInteger(h) && h >= 0 && h <= 23) {
      onUpdateProfile({
        hour: h,
        hasBirthTime: true,
        lockedShichenBranch: null,
        ...(hasBirthDate ? { id: 'custom' } : {}),
      });
    }
  }

  function handleHourBlur() {
    if (hourDraft === '') {
      if (hasBirthTime) {
        setHourDraft(String(profile.hour));
      }
      return;
    }
    const clamped = Math.min(23, Math.max(0, Number(hourDraft) || 0));
    setHourDraft(String(clamped));
    onUpdateProfile({
      hour: clamped,
      hasBirthTime: true,
      lockedShichenBranch: null,
      ...(hasBirthDate ? { id: 'custom' } : {}),
    });
  }

  function handleMinuteChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setMinuteDraft(next);
    if (next === '') return;
    const m = Number(next);
    if (Number.isInteger(m) && m >= 0 && m <= 59) {
      onUpdateProfile({
        minute: m,
        hasBirthTime: true,
        lockedShichenBranch: null,
        ...(hasBirthDate ? { id: 'custom' } : {}),
      });
    }
  }

  function handleMinuteBlur() {
    if (minuteDraft === '') {
      if (hasBirthTime) {
        setMinuteDraft(String(profile.minute));
      }
      return;
    }
    const clamped = Math.min(59, Math.max(0, Number(minuteDraft) || 0));
    setMinuteDraft(String(clamped));
    onUpdateProfile({
      minute: clamped,
      hasBirthTime: true,
      lockedShichenBranch: null,
      ...(hasBirthDate ? { id: 'custom' } : {}),
    });
  }

  function handleCertaintyModeChange(mode: BirthTimeCertaintyMode) {
    if (mode === 'EXACT_TIME') {
      onUpdateProfile({
        hourCertaintyMode: 'EXACT_TIME',
        lockedShichenBranch: null,
        ...(hasBirthDate ? { id: 'custom' } : {}),
      });
    } else if (mode === 'TIME_WINDOW') {
      const chip =
        TIME_WINDOW_CHIPS.find((c) => c.id === profile.birthTimeWindow) ?? TIME_WINDOW_CHIPS[0]!;
      onUpdateProfile({
        hourCertaintyMode: 'TIME_WINDOW',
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
    if (isLunar && isConvertingCalendar) {
      pendingSubmitTargetRef.current = target;
      return;
    }
    if (!hasBirthDate) {
      const ok = isLunar
        ? validateAndCommitLunar(dayDraft, monthDraft, yearDraft, leapDraft)
        : validateAndCommitSolar(dayDraft, monthDraft, yearDraft);
      if (!ok) {
        setDateError('Vui lòng nhập ngày, tháng và năm sinh của bạn (hoặc bấm chọn một hồ sơ mẫu bên dưới).');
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

  return (
    <section className="vm-ritual-tray" aria-label="Bàn nhập thông tin ngày giờ sinh">
      {inlineNotice && (
        <div
          className="vm-callout vm-callout-gold"
          role="status"
          style={{ padding: '0.55rem 0.85rem', fontSize: '0.875rem', fontWeight: 600 }}
        >
          {inlineNotice}
        </div>
      )}

      {/* Compact Quick-Preset Bar at Top of Form */}
      <div className="vm-preset-strip">
        <div className="vm-preset-pills">
          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
            Dùng lá số mẫu:
          </span>
          {DEMO_PRESETS.map((preset) => {
            const isActive = profile.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`vm-btn vm-btn-sm ${isActive ? 'vm-btn-ink' : ''}`}
                title={preset.description}
                onClick={() => onSelectPreset(preset.profile)}
              >
                <span>{preset.title}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {isPresetActive && onResetBlank && (
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              onClick={onResetBlank}
            >
              <span>Xóa mẫu (nhập mới)</span>
            </button>
          )}
          {onToggleChartPreview && (
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              aria-pressed={showChartPreview}
              onClick={onToggleChartPreview}
            >
              <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{showChartPreview ? 'Thu gọn biểu đồ 12 cung' : 'Xem trước biểu đồ 12 cung'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Two-Column Calibration Form + Real-Time Solar Telemetry */}
      <div className="vm-grid-2col">
        {/* Left: Input Form */}
        <section
          className="vm-card vm-step1-card"
          aria-labelledby="step1-form-heading"
          style={{ padding: '0.95rem 1.2rem' }}
        >
          <div
            className="vm-card-header"
            style={{ paddingBottom: '0.5rem', marginBottom: '0.6rem', alignItems: 'center' }}
          >
            <h1 id="step1-form-heading" className="vm-section-title" style={{ fontSize: '1.3125rem' }}>
              Thông Tin Ngày &amp; Giờ Sinh
            </h1>
            {onCloseTray && (
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onCloseTray();
                }}
              >
                <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Quay lại lá số</span>
              </button>
            )}
          </div>

          <form
            className="vm-step1-form"
            onSubmit={(e) => e.preventDefault()}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-fullname">
                  Họ và tên (hoặc tên gọi)
                </label>
                <input
                  id="vm-fullname"
                  type="text"
                  className="vm-input"
                  placeholder="Nhập họ tên (tùy chọn)"
                  value={profile.fullName}
                  onChange={(e) =>
                    onUpdateProfile(
                      hasBirthDate ? { fullName: e.target.value, id: 'custom' } : { fullName: e.target.value },
                    )
                  }
                />
              </div>

              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-gender">
                  Giới tính
                </label>
                <select
                  id="vm-gender"
                  className="vm-select"
                  value={profile.gender}
                  onChange={(e) => {
                    const gender = e.target.value === 'female' ? 'female' : 'male';
                    onUpdateProfile(hasBirthDate ? { gender, id: 'custom' } : { gender });
                  }}
                >
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                </select>
              </div>
            </div>

            {/* Solar / Lunar Calendar Toggle + Date Entry */}
            <div
              className="vm-step1-section"
              style={{
                paddingTop: '0.65rem',
                borderTop: '1px solid var(--border-fine)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.45rem',
                }}
              >
                <span className="vm-label" style={{ margin: 0, justifyContent: 'flex-start' }}>
                  <Calendar size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>Loại lịch</span>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <div
                    role="group"
                    aria-label="Chọn loại lịch nhập ngày sinh"
                    className="vm-tab-list"
                  >
                    <button
                      type="button"
                      aria-pressed={!isLunar}
                      className={`vm-tab-btn ${!isLunar ? 'active' : ''}`}
                      style={{ minHeight: '44px' }}
                      onClick={() => handleCalendarSwitch('solar')}
                    >
                      {!isLunar && (
                        <m.span
                          layoutId="calendar-type-pill"
                          className="vm-tab-pill"
                          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                        />
                      )}
                      <span style={{ position: 'relative', zIndex: 1 }}>Dương lịch</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isLunar}
                      className={`vm-tab-btn ${isLunar ? 'active' : ''}`}
                      style={{ minHeight: '44px' }}
                      onClick={() => handleCalendarSwitch('lunar')}
                    >
                      {isLunar && (
                        <m.span
                          layoutId="calendar-type-pill"
                          className="vm-tab-pill"
                          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                        />
                      )}
                      <span style={{ position: 'relative', zIndex: 1 }}>Âm lịch</span>
                    </button>
                  </div>
                  {!isLunar && (
                    <>
                      <input
                        ref={nativeDatePickerRef}
                        type="date"
                        min="1900-01-01"
                        max="2100-12-31"
                        tabIndex={-1}
                        aria-label="Chọn ngày tháng năm Dương lịch"
                        style={{ display: 'none' }}
                        value={
                          hasBirthDate
                            ? `${String(profile.year).padStart(4, '0')}-${pad2(profile.month)}-${pad2(profile.day)}`
                            : ''
                        }
                        onBlur={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        onChange={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.target.value) {
                            handleDatePaste(e.target.value);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="vm-btn vm-btn-sm"
                        title="Mở bảng chọn ngày tháng năm Dương lịch"
                        style={{ padding: '0.32rem 0.65rem' }}
                        onClick={() => {
                          sacredAudio.playWoodblockTap();
                          const el = nativeDatePickerRef.current as
                            | (HTMLInputElement & { showPicker?: () => void })
                            | null;
                          if (el?.showPicker) {
                            try {
                              el.style.display = 'block';
                              el.style.position = 'fixed';
                              el.style.width = '44px';
                              el.style.height = '44px';
                              el.style.opacity = '0';
                              el.style.pointerEvents = 'none';
                              el.showPicker();
                              return;
                            } catch {
                              el.style.display = 'none';
                            }
                          }
                          document.getElementById('vm-day')?.focus();
                        }}
                      >
                        <Calendar size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>Chọn nhanh trên lịch</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="vm-date-grid">
                <div className="vm-field">
                  <label className="vm-label" htmlFor="vm-day">
                    {isLunar ? 'Ngày ÂL' : 'Ngày DL'}
                  </label>
                  <input
                    id="vm-day"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="VD: 31"
                    className="vm-input mono"
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'vm-date-error' : undefined}
                    value={dayDraft}
                    onPaste={(e) => {
                      if (handleDatePaste(e.clipboardData.getData('text'))) {
                        e.preventDefault();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        handleDateArrowStep('day', 1);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        handleDateArrowStep('day', -1);
                      } else if (e.key === '/' || e.key === '-') {
                        e.preventDefault();
                        document.getElementById('vm-month')?.focus();
                      }
                    }}
                    onChange={(e) => handleDayChange(e.target.value)}
                    onBlur={() => handleDateBlur('day')}
                  />
                </div>

                <div className="vm-field">
                  <label className="vm-label" htmlFor="vm-month">
                    {isLunar ? 'Tháng ÂL' : 'Tháng DL'}
                  </label>
                  <input
                    id="vm-month"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="VD: 08"
                    className="vm-input mono"
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'vm-date-error' : undefined}
                    value={monthDraft}
                    onPaste={(e) => {
                      if (handleDatePaste(e.clipboardData.getData('text'))) {
                        e.preventDefault();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        handleDateArrowStep('month', 1);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        handleDateArrowStep('month', -1);
                      } else if (e.key === '/' || e.key === '-') {
                        e.preventDefault();
                        document.getElementById('vm-year')?.focus();
                      }
                    }}
                    onChange={(e) => handleMonthChange(e.target.value)}
                    onBlur={() => handleDateBlur('month')}
                  />
                </div>

                <div className="vm-field">
                  <label className="vm-label" htmlFor="vm-year">
                    {isLunar ? 'Năm ÂL' : 'Năm DL'}
                  </label>
                  <input
                    id="vm-year"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="VD: 2006"
                    className="vm-input mono"
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'vm-date-error' : undefined}
                    value={yearDraft}
                    onPaste={(e) => {
                      if (handleDatePaste(e.clipboardData.getData('text'))) {
                        e.preventDefault();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        handleDateArrowStep('year', 1);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        handleDateArrowStep('year', -1);
                      }
                    }}
                    onChange={(e) => handleYearChange(e.target.value)}
                    onBlur={() => handleDateBlur('year')}
                  />
                </div>
              </div>


              {isLunar && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px dashed var(--border-fine)',
                  }}
                >
                  <label
                    htmlFor="vm-lunar-leap"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      minHeight: '44px',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: isLeapCheckboxEnabled ? 'var(--ink-deep)' : 'var(--ink-muted)',
                      cursor: isLeapCheckboxEnabled ? 'pointer' : 'not-allowed',
                    }}
                  >
                    <input
                      id="vm-lunar-leap"
                      type="checkbox"
                      style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)' }}
                      checked={isLeapCheckboxEnabled && leapDraft}
                      disabled={!isLeapCheckboxEnabled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        // ponytail: optimistic checkbox state avoids controlled-input snapback during async calendar convert
                        setLeapDraft(checked);
                        validateAndCommitLunar(dayDraft, monthDraft, yearDraft, checked);
                      }}
                    />
                    <span>
                      Tháng Nhuận
                      {matchedLeapInfo
                        ? isLeapCheckboxEnabled
                          ? ` (Năm ${matchedLeapInfo.lunarYear} có nhuận tháng ${matchedLeapInfo.leapMonth})`
                          : matchedLeapInfo.leapMonth
                            ? ` (Năm ${matchedLeapInfo.lunarYear} chỉ nhuận tháng ${matchedLeapInfo.leapMonth})`
                            : ` (Năm ${matchedLeapInfo.lunarYear} không nhuận)`
                        : ''}
                    </span>
                  </label>

                  <span
                    className="vm-badge"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-deep)',
                    }}
                  >
                    Quy đổi Dương lịch: {pad2(profile.day)}/{pad2(profile.month)}/{profile.year}
                  </span>
                </div>
              )}

              {dateError && (
                <div
                  id="vm-date-error"
                  role="alert"
                  className="vm-callout vm-callout-vermilion"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--vermilion-ink)',
                  }}
                >
                  <AlertTriangle
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    style={{ flexShrink: 0, marginTop: '3px' }}
                  />
                  <span>{dateError}</span>
                </div>
              )}
            </div>

            {/* 3 Birth-Time Certainty Modes */}
            <div
              className="vm-step1-section"
              style={{
                paddingTop: '0.65rem',
                borderTop: '1px solid var(--border-fine)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <span className="vm-label" style={{ margin: 0, justifyContent: 'flex-start' }}>
                  <Clock size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>Bạn có nhớ giờ sinh không?</span>
                </span>
                <div
                  role="group"
                  aria-label="Chọn mức độ nhớ giờ sinh"
                  className="vm-tab-list vm-certainty-tabs"
                >
                  {CERTAINTY_MODES.map((mode) => {
                    const active = profile.hourCertaintyMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={active}
                        className={`vm-tab-btn ${active ? 'active' : ''}`}
                        style={{ minHeight: '44px' }}
                        onClick={() => handleCertaintyModeChange(mode.id)}
                      >
                        {active && (
                          <m.span
                            layoutId="certainty-mode-pill"
                            className="vm-tab-pill"
                            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                          />
                        )}
                        <span style={{ position: 'relative', zIndex: 1 }}>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {profile.hourCertaintyMode === 'EXACT_TIME' && (
                <div className="vm-exact-time-grid">
                  <div className="vm-field">
                    <label className="vm-label" htmlFor="vm-hour">
                      Giờ (0–23)
                    </label>
                    <input
                      id="vm-hour"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="0–23"
                      className="vm-input mono"
                      value={hourDraft}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                          e.preventDefault();
                          const step = e.key === 'ArrowUp' ? 1 : -1;
                          const cur = Number(hourDraft) || 0;
                          const next = (((cur + step) % 24) + 24) % 24;
                          sacredAudio.playBronzeDetent();
                          handleHourChange(String(next));
                        } else if (e.key === ':') {
                          e.preventDefault();
                          document.getElementById('vm-minute')?.focus();
                        }
                      }}
                      onChange={(e) => handleHourChange(e.target.value)}
                      onBlur={handleHourBlur}
                    />
                  </div>

                  <div className="vm-field">
                    <label className="vm-label" htmlFor="vm-minute">
                      Phút (0–59)
                    </label>
                    <input
                      id="vm-minute"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="00"
                      className="vm-input mono"
                      value={minuteDraft}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                          e.preventDefault();
                          const step = e.key === 'ArrowUp' ? 5 : -5;
                          const cur = Number(minuteDraft) || 0;
                          const next = (((cur + step) % 60) + 60) % 60;
                          sacredAudio.playBronzeDetent();
                          handleMinuteChange(String(next));
                        }
                      }}
                      onChange={(e) => handleMinuteChange(e.target.value)}
                      onBlur={handleMinuteBlur}
                    />
                  </div>

                  <div className="vm-field vm-shichen-field">
                    <label className="vm-label" htmlFor="vm-shichen-quick">
                      Chọn nhanh canh giờ
                    </label>
                    <select
                      id="vm-shichen-quick"
                      className="vm-select"
                      value={(() => {
                        if (hourDraft === '') return '';
                        const h = Number(hourDraft);
                        if (!Number.isInteger(h) || h < 0 || h > 23) return '';
                        return (
                          SHICHEN_QUICK_OPTIONS.find((opt) => opt.matchHours.includes(h))?.id ?? ''
                        );
                      })()}
                      onChange={(e) => {
                        const chosen = SHICHEN_QUICK_OPTIONS.find((o) => o.id === e.target.value);
                        if (!chosen) return;
                        sacredAudio.playBronzeDetent();
                        setHourDraft(String(chosen.repHour));
                        setMinuteDraft(String(chosen.repMinute));
                        onUpdateProfile({
                          hour: chosen.repHour,
                          minute: chosen.repMinute,
                          hasBirthTime: true,
                          lockedShichenBranch: null,
                          ...(hasBirthDate ? { id: 'custom' } : {}),
                        });
                      }}
                    >
                      <option value="">Chọn theo 12 canh giờ...</option>
                      {SHICHEN_QUICK_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {profile.hourCertaintyMode === 'TIME_WINDOW' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div
                    role="group"
                    aria-label="Chọn khoảng buổi sinh"
                    style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}
                  >
                    {TIME_WINDOW_CHIPS.map((chip) => {
                      const active = profile.birthTimeWindow === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          aria-pressed={active}
                          className={`vm-btn vm-btn-sm ${active ? 'vm-btn-ink' : ''}`}
                          onClick={() => handleSelectWindowChip(chip)}
                        >
                          <span>
                            {chip.label} ({chip.range})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                    Không cần đoán từng phút: Bước 2 sẽ hỏi vài câu đơn giản để chọn khung giờ sát nhất.
                  </p>
                </div>
              )}

              {profile.hourCertaintyMode === 'UNKNOWN' && (
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  Không cần đoán giờ: Bước 2 sẽ giúp bạn tìm lại khung giờ sinh phù hợp qua các mốc cuộc đời.
                </p>
              )}
            </div>

            {/* Birth Location Autocomplete */}
            <div className="vm-step1-section" style={{ paddingTop: '0.55rem', borderTop: '1px solid var(--border-fine)' }}>
              <LocationAutocomplete
                label="Nơi sinh"
                helperTag={showScholarlyXRay ? 'WGS-84' : 'Tỉnh / Quận'}
                placeholder="Ví dụ: Hà Nội, Sài Gòn, Đà Nẵng..."
                value={profile.birthLocation}
                onChange={(loc) => {
                  const patch = hasBirthDate
                    ? { birthLocation: loc, id: 'custom' }
                    : { birthLocation: loc };
                  if (isLunar && !dateError) {
                    onUpdateProfile(patch);
                    validateAndCommitLunar(
                      dayDraft,
                      monthDraft,
                      yearDraft,
                      leapDraft,
                      profile.calendarMode,
                      loc,
                    );
                  } else {
                    onUpdateProfile(patch);
                  }
                }}
              />
              <div className="vm-quick-city-row" aria-label="Chọn nhanh thành phố lớn">
                {(['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ'] as const).map((city) => {
                  const isActiveCity = profile.birthLocation.trim().toLowerCase() === city.toLowerCase();
                  return (
                    <button
                      key={city}
                      type="button"
                      className={`vm-quick-city-pill ${isActiveCity ? 'active' : ''}`}
                      onClick={() => {
                        const patch = hasBirthDate
                          ? { birthLocation: city, id: 'custom' }
                          : { birthLocation: city };
                        onUpdateProfile(patch);
                      }}
                    >
                      {city === 'TP. Hồ Chí Minh' ? 'TP.HCM' : city}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Collapsed-by-Default Advanced Options */}
            <div className="vm-advanced-wrap">
              <button
                type="button"
                className="vm-advanced-toggle"
                aria-expanded={showAdvanced}
                aria-controls="step1-advanced-fields"
                onClick={() => setShowAdvanced((open) => !open)}
              >
                <span>Tùy chọn nâng cao (nơi ở hiện nay, âm lịch, nghề nghiệp)</span>
                <ChevronDown
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  style={{
                    flexShrink: 0,
                    transform: showAdvanced ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.16s ease',
                  }}
                />
              </button>

              {showAdvanced && (
                <div
                  id="step1-advanced-fields"
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', paddingTop: '0.25rem' }}
                >
                  <LocationAutocomplete
                    label="Nơi ở / làm việc hiện nay (tùy chọn)"
                    helperTag="nếu khác nơi sinh"
                    placeholder="Bỏ trống nếu sống tại nơi sinh..."
                    value={profile.currentLocation}
                    allowEmpty={true}
                    onChange={(dest) =>
                      onUpdateProfile(
                        hasBirthDate
                          ? { currentLocation: dest, id: 'custom' }
                          : { currentLocation: dest },
                      )
                    }
                  />

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                      gap: '0.65rem',
                    }}
                  >
                    <div className="vm-field">
                      <label className="vm-label" htmlFor="vm-cal-mode">
                        Lịch Âm áp dụng
                      </label>
                      <select
                        id="vm-cal-mode"
                        className="vm-select"
                        value={profile.calendarMode}
                        onChange={(e) => {
                          const nextMode = e.target.value as CalendarMode;
                          onUpdateProfile({ calendarMode: nextMode });
                          if (isLunar && !dateError) {
                            validateAndCommitLunar(
                              dayDraft,
                              monthDraft,
                              yearDraft,
                              leapDraft,
                              nextMode,
                              profile.birthLocation,
                            );
                          }
                        }}
                      >
                        <option value="VN_HISTORICAL">
                          {showScholarlyXRay ? 'Lịch sử VN (QĐ 121-CP)' : 'Lịch Việt Nam (mặc định)'}
                        </option>
                        <option value="VN_UTC7">Việt Nam (UTC+7)</option>
                        <option value="CN_UTC8">Bắc Kinh (UTC+8)</option>
                      </select>
                    </div>

                    <div className="vm-field">
                      <label className="vm-label" htmlFor="vm-leap-policy">
                        Cách tính tháng nhuận
                      </label>
                      <select
                        id="vm-leap-policy"
                        className="vm-select"
                        value={profile.leapMonthPolicy}
                        onChange={(e) =>
                          onUpdateProfile({ leapMonthPolicy: e.target.value as LeapMonthPolicy })
                        }
                      >
                        <option value="keep">Giữ nguyên tháng nhuận</option>
                        <option value="split-15">Tách nửa tháng (trước/sau rằm)</option>
                        <option value="next-month">Tính sang tháng kế tiếp</option>
                      </select>
                    </div>

                    <div className="vm-field">
                      <label className="vm-label" htmlFor="vm-career-cat">
                        Lĩnh vực công việc
                      </label>
                      <select
                        id="vm-career-cat"
                        className="vm-select"
                        value={profile.careerCategory}
                        onChange={(e) => onUpdateProfile({ careerCategory: e.target.value })}
                      >
                        <option value="engineering_tech">Kỹ thuật · Công nghệ</option>
                        <option value="finance_business">Tài chính · Kinh doanh</option>
                        <option value="medicine_research">Y dược · Nghiên cứu</option>
                        <option value="law_governance">Quản trị · Pháp chế</option>
                        <option value="arts_education">Giáo dục · Sáng tạo</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Ceremonial Seal CTA Hierarchy (Supports both 0.85s Press-and-Hold Charge & Instant Click) */}
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
              {profile.hourCertaintyMode === 'EXACT_TIME' ? (
                <>
                  <button
                    type="button"
                    className="vm-btn vm-btn-primary vm-seal-hold-btn"
                    disabled={Boolean(dateError)}
                    onPointerDown={() => startSealHold(3)}
                    onPointerUp={cancelSealHold}
                    onPointerLeave={cancelSealHold}
                    onPointerCancel={cancelSealHold}
                    onClick={() => handleSealButtonClick(3)}
                  >
                    <span
                      className="vm-seal-hold-fill"
                      style={{ transform: `scaleX(${sealHoldPct})` }}
                      aria-hidden="true"
                    />
                    <Stamp size={16} strokeWidth={1.5} aria-hidden="true" style={{ position: 'relative', zIndex: 1 }} />
                    <span style={{ position: 'relative', zIndex: 1 }}>Xem lá số &amp; luận giải ngay</span>
                    <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" style={{ position: 'relative', zIndex: 1 }} />
                  </button>
                  <button
                    type="button"
                    className="vm-btn"
                    disabled={Boolean(dateError)}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      handleSubmitStep(2);
                    }}
                  >
                    <span>Chưa chắc giờ sinh? Kiểm tra lại</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="vm-btn vm-btn-primary vm-seal-hold-btn"
                  disabled={Boolean(dateError)}
                  onPointerDown={() => startSealHold(2)}
                  onPointerUp={cancelSealHold}
                  onPointerLeave={cancelSealHold}
                  onPointerCancel={cancelSealHold}
                  onClick={() => handleSealButtonClick(2)}
                >
                  <span
                    className="vm-seal-hold-fill"
                    style={{ transform: `scaleX(${sealHoldPct})` }}
                    aria-hidden="true"
                  />
                  <Stamp size={16} strokeWidth={1.5} aria-hidden="true" style={{ position: 'relative', zIndex: 1 }} />
                  <span style={{ position: 'relative', zIndex: 1 }}>Tìm giờ sinh phù hợp</span>
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" style={{ position: 'relative', zIndex: 1 }} />
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right: Calm Plain-Language Birth Summary */}
        <section className="vm-card" aria-labelledby="step1-telemetry-heading">
          <div className="vm-card-header">
            <div>
              <h2 id="step1-telemetry-heading" className="vm-section-title">
                {hasBirthDate ? 'Thiên Thời & Tọa Độ Đã Khắc' : 'Quy đổi Âm lịch & giờ mặt trời tự động'}
              </h2>
              <p className="vm-subtitle">
                {!hasBirthDate ? (
                  <>
                    Điền ngày sinh ở bên trái để tự động quy đổi sang Âm lịch Việt Nam, tiết khí và giờ sinh theo mặt
                    trời tại nơi sinh.
                  </>
                ) : !temporal ? (
                  <>Đang đồng bộ Thiên Thời &amp; tọa độ nơi sinh...</>
                ) : profile.hourCertaintyMode !== 'EXACT_TIME' ? (
                  <>
                    Ngày đã chọn · Tiết <strong>{temporal.solarTerm.termNameVi}</strong> (sẽ tìm lại giờ sinh ở bước tiếp theo)
                  </>
                ) : (
                  <>
                    Giờ sinh theo mặt trời tại nơi sinh:{' '}
                    <strong className="mono" style={{ color: 'var(--vermilion-ink)' }}>
                      {temporal.trueSolarTime.formattedTime}
                    </strong>{' '}
                    (Giờ {temporal.trueSolarTime.shichenBranchVi}) ·{' '}
                    <span style={{ whiteSpace: 'nowrap' }}>
                      Tiết <strong>{temporal.solarTerm.termNameVi}</strong>
                    </span>
                  </>
                )}
              </p>
            </div>
            {showScholarlyXRay && (
              <span className="sovana-badge">
                <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>JPL DE440s</span>
              </span>
            )}
          </div>

          {!hasBirthDate || !temporal ? (
            <dl style={{ margin: 0, display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '0.85rem 0', borderTop: '1px solid var(--border-fine)' }}>
                <dt style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  Hỗ trợ cả Dương lịch &amp; Âm lịch Việt Nam
                </dt>
                <dd style={{ margin: '0.3rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  Tự động nhận diện tháng nhuận Âm lịch và quy đổi múi giờ lịch sử Việt Nam từng thời kỳ.
                </dd>
              </div>
              <div style={{ padding: '0.85rem 0', borderTop: '1px solid var(--border-fine)' }}>
                <dt style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  Quên giờ sinh vẫn xem được
                </dt>
                <dd style={{ margin: '0.3rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  Nếu chỉ nhớ khoảng buổi (sáng, trưa, chiều, tối) hoặc không nhớ giờ, hệ thống sẽ hỏi vài mốc đời
                  thực để tìm lại khung giờ sát nhất.
                </dd>
              </div>
              <div style={{ padding: '0.85rem 0', borderTop: '1px solid var(--border-fine)' }}>
                <dt style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  Riêng tư &amp; miễn phí 100%
                </dt>
                <dd style={{ margin: '0.3rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  Không cần tạo tài khoản, không thu phí, không lưu thông tin cá nhân lên máy chủ.
                </dd>
              </div>
            </dl>
          ) : (
            <>
              {/* Boundary Uncertainty Alert */}
              {temporal.uncertainty.isBoundaryAmbiguous && profile.hourCertaintyMode === 'EXACT_TIME' && (
            <div
              role="alert"
              className="vm-callout vm-callout-vermilion"
              style={{ marginBottom: '1rem' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontWeight: 700,
                  color: 'var(--vermilion-ink)',
                  marginBottom: '0.25rem',
                }}
              >
                <AlertTriangle size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>Giờ sinh gần sát ranh giới chuyển giờ</span>
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                {temporal.uncertainty.isShichenBoundaryAmbiguous && (
                  <span>
                    Giờ sinh thật cách mốc đổi giờ chỉ <strong>{shichenGapMin} phút</strong>.{' '}
                  </span>
                )}
                {temporal.uncertainty.isSolarTermBoundaryAmbiguous && (
                  <span>
                    Cách thời điểm giao tiết khí chỉ <strong>{termGapMin} phút</strong>.{' '}
                  </span>
                )}
                {temporal.uncertainty.isContestedTimezone && (
                  <span>Giai đoạn chuyển đổi múi giờ lịch sử 1945–1954. </span>
                )}
                Bạn có thể bấm <strong>Chưa chắc giờ sinh? Kiểm tra lại</strong> để chọn khung giờ khớp nhất.
              </div>
            </div>
          )}

          {/* Clean 3-Row Summary */}
          <dl style={{ margin: 0, display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                padding: '0.85rem 0',
                borderTop: '1px solid var(--border-fine)',
              }}
            >
              <dt
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  color: 'var(--ink-deep)',
                }}
              >
                <span>Ngày Âm lịch tương ứng</span>
                {divergenceNote ? (
                  <button
                    ref={divergenceBtnRef}
                    type="button"
                    data-testid="vn-cn-divergence-tooltip-btn"
                    className="vm-badge vm-badge-gold vm-calendar-tooltip-trigger"
                    aria-expanded={openCalendarNote === 'divergence'}
                    aria-controls="vm-vn-cn-divergence-panel"
                    onClick={() =>
                      setOpenCalendarNote((cur) => (cur === 'divergence' ? null : 'divergence'))
                    }
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      flexWrap: 'nowrap',
                      gap: '0.375rem',
                      minHeight: '44px',
                      minWidth: '44px',
                      maxWidth: '100%',
                      padding: '0.4rem 0.72rem',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      whiteSpace: 'normal',
                      textAlign: 'left',
                      cursor: 'pointer',
                      touchAction: 'manipulation',
                    }}
                  >
                    <Info size={15} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0 }} />
                    <span style={{ minWidth: 0 }}>Khác giữa lịch VN &amp; TQ</span>
                  </button>
                ) : hasVnCnDivergence ? (
                  <span className="vm-badge vm-badge-gold">Khác giữa lịch VN &amp; TQ</span>
                ) : (
                  <span className="vm-badge vm-badge-consensus">Âm lịch {temporal.lunarActive.lunarYear}</span>
                )}
              </dt>
              <dd style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span>
                    Ngày <strong>{temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}</strong>
                    {temporal.lunarActive.isLeapMonth ? ' nhuận' : ''}/{temporal.lunarActive.lunarYear} · Tiết{' '}
                    <strong>{temporal.solarTerm.termNameVi}</strong>
                  </span>
                  {solarTermNote && (
                    <button
                      ref={solarTermBtnRef}
                      type="button"
                      data-testid="solar-term-tooltip-btn"
                      className="vm-btn vm-btn-sm vm-calendar-tooltip-trigger"
                      aria-expanded={openCalendarNote === 'solarTerm'}
                      aria-controls="vm-solar-term-panel"
                      onClick={() =>
                        setOpenCalendarNote((cur) => (cur === 'solarTerm' ? null : 'solarTerm'))
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        flexWrap: 'nowrap',
                        gap: '0.375rem',
                        minHeight: '44px',
                        minWidth: '44px',
                        maxWidth: '100%',
                        padding: '0.38rem 0.72rem',
                        fontSize: '0.8125rem',
                        whiteSpace: 'normal',
                        textAlign: 'left',
                      }}
                    >
                      <Info size={15} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span style={{ minWidth: 0 }}>Tiết {temporal.solarTerm.termNameVi} · Chi tiết</span>
                    </button>
                  )}
                </div>

                {festivalNote && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <button
                      ref={festivalBtnRef}
                      type="button"
                      data-testid="lunar-festival-tooltip-btn"
                      className="vm-badge vm-badge-gold vm-calendar-tooltip-trigger"
                      aria-expanded={openCalendarNote === 'festival'}
                      aria-controls="vm-lunar-festival-panel"
                      onClick={() =>
                        setOpenCalendarNote((cur) => (cur === 'festival' ? null : 'festival'))
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        flexWrap: 'nowrap',
                        gap: '0.375rem',
                        minHeight: '44px',
                        minWidth: '44px',
                        maxWidth: '100%',
                        padding: '0.4rem 0.72rem',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        whiteSpace: 'normal',
                        textAlign: 'left',
                        cursor: 'pointer',
                        touchAction: 'manipulation',
                      }}
                    >
                      <Info size={15} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span style={{ minWidth: 0 }}>Ngày lễ/tiết: {festivalNote.titleVi}</span>
                    </button>
                  </div>
                )}

                {(hasVnCnDivergence || showScholarlyXRay) && (
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--ink-muted)',
                      marginTop: '0.45rem',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    Lịch VN (UTC+7): {formatLunarShortVi(temporal.lunarVn)} · Lịch Bắc Kinh (UTC+8):{' '}
                    {formatLunarShortVi(temporal.lunarCn)}
                  </div>
                )}

                {openCalendarNote === 'festival' && festivalNote && (
                  <div
                    ref={calendarPanelRef}
                    id="vm-lunar-festival-panel"
                    role="region"
                    aria-label={`Chú giải ngày lễ hoặc tiết ${festivalNote.titleVi}`}
                    data-testid="lunar-festival-tooltip-panel"
                    className="vm-callout vm-calendar-tooltip-card"
                    style={{
                      marginTop: '0.6rem',
                      padding: '0.75rem 0.85rem',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--ink-deep)',
                      maxWidth: '100%',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--astral-gold-ink)' }}>
                          {festivalNote.titleVi}
                        </div>
                        <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink-deep)' }}>
                          {festivalNote.subtitleVi}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Đóng chú giải ngày lễ Âm lịch"
                        onClick={() => {
                          setOpenCalendarNote(null);
                          festivalBtnRef.current?.focus();
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minHeight: '44px',
                          minWidth: '44px',
                          padding: 0,
                          flexShrink: 0,
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-strong)',
                          background: 'var(--bg-surface)',
                          color: 'var(--ink-deep)',
                          cursor: 'pointer',
                          touchAction: 'manipulation',
                        }}
                      >
                        <X size={16} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                      {festivalNote.educationalNoteVi}
                    </p>
                  </div>
                )}

                {openCalendarNote === 'solarTerm' && solarTermNote && (
                  <div
                    ref={calendarPanelRef}
                    id="vm-solar-term-panel"
                    role="region"
                    aria-label={`Chú giải Tiết ${solarTermNote.termNameVi}`}
                    data-testid="solar-term-tooltip-panel"
                    className="vm-callout vm-calendar-tooltip-card"
                    style={{
                      marginTop: '0.6rem',
                      padding: '0.75rem 0.85rem',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--ink-deep)',
                      maxWidth: '100%',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--astral-gold-ink)' }}>
                          Tiết {solarTermNote.termNameVi}
                        </div>
                        <div
                          className="mono"
                          style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink-deep)' }}
                        >
                          Kinh độ hoàng đạo {solarTermNote.longitudeDeg}° · {solarTermNote.seasonVi}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Đóng chú giải tiết khí"
                        onClick={() => {
                          setOpenCalendarNote(null);
                          solarTermBtnRef.current?.focus();
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minHeight: '44px',
                          minWidth: '44px',
                          padding: 0,
                          flexShrink: 0,
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-strong)',
                          background: 'var(--bg-surface)',
                          color: 'var(--ink-deep)',
                          cursor: 'pointer',
                          touchAction: 'manipulation',
                        }}
                      >
                        <X size={16} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                      {solarTermNote.educationalNoteVi}
                    </p>
                  </div>
                )}

                {openCalendarNote === 'divergence' && divergenceNote && (
                  <div
                    ref={calendarPanelRef}
                    id="vm-vn-cn-divergence-panel"
                    role="region"
                    aria-label="Giải thích chênh lệch lịch Việt Nam và Bắc Kinh"
                    data-testid="vn-cn-divergence-tooltip-panel"
                    className="vm-callout vm-calendar-tooltip-card"
                    style={{
                      marginTop: '0.6rem',
                      padding: '0.75rem 0.85rem',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--ink-deep)',
                      maxWidth: '100%',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--astral-gold-ink)' }}>
                          Chênh lệch Âm lịch Việt Nam (UTC+7) &amp; Bắc Kinh (UTC+8)
                        </div>
                        <div
                          className="mono"
                          style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink-deep)', marginTop: '0.15rem' }}
                        >
                          Việt Nam (UTC+7): {formatLunarShortVi(temporal.lunarVn)} · Bắc Kinh (UTC+8):{' '}
                          {formatLunarShortVi(temporal.lunarCn)}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Đóng chú giải chênh lệch lịch"
                        onClick={() => {
                          setOpenCalendarNote(null);
                          divergenceBtnRef.current?.focus();
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minHeight: '44px',
                          minWidth: '44px',
                          padding: 0,
                          flexShrink: 0,
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-strong)',
                          background: 'var(--bg-surface)',
                          color: 'var(--ink-deep)',
                          cursor: 'pointer',
                          touchAction: 'manipulation',
                        }}
                      >
                        <X size={16} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                      {divergenceNote}
                    </p>
                  </div>
                )}
              </dd>
            </div>

            <div
              style={{
                padding: '0.85rem 0',
                borderTop: '1px solid var(--border-fine)',
              }}
            >
              <dt
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  color: 'var(--ink-deep)',
                }}
              >
                <span>Múi giờ nơi sinh</span>
                <span className="vm-badge vm-badge-vermilion">{temporal.timezone.utcOffsetLabel}</span>
              </dt>
              <dd style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                {showScholarlyXRay && (
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
                    Chế độ: {temporal.timezone.regimeId} ({temporal.timezone.zoneId}) · Kinh độ{' '}
                    {temporal.location.lon.toFixed(4)}°E ({lonCorrMin} phút) · EoT {eotMin} phút · Tổng {totalCorrMin} phút
                  </div>
                )}
                <div>{temporal.timezone.historicalNote}</div>
              </dd>
            </div>

            {profile.currentLocation.trim() !== '' && temporal.migration && (
              <div
                style={{
                  padding: '0.85rem 0',
                  borderTop: '1px solid var(--border-fine)',
                }}
              >
                <dt
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontWeight: 700,
                    fontSize: '0.9375rem',
                    color: 'var(--ink-deep)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <MapPin size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>
                      {showScholarlyXRay ? 'Vector Di cư Trắc địa WGS-84 Vincenty' : 'Nơi ở hiện tại'}
                    </span>
                  </span>
                  <span className="vm-badge vm-badge-gold">
                    {Math.round(temporal.migration.distanceMeters / 1000)} km từ nơi sinh
                  </span>
                </dt>
                <dd style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                  {temporal.migration.isSignificantMigration ? (
                    <>
                      Đang sinh sống cách nơi sinh khoảng{' '}
                      <strong>{Math.round(temporal.migration.distanceMeters / 1000)} km</strong>, ảnh hưởng thêm{' '}
                      <span style={{ whiteSpace: 'nowrap' }}>
                        tới <strong>Cung {temporal.migration.palaceBranchVi}</strong>.
                      </span>
                    </>
                  ) : (
                    <>Khoảng cách gần nơi sinh (dưới 30 km).</>
                  )}
                </dd>
              </div>
            )}
          </dl>
            </>
          )}
        </section>
      </div>
    </section>
  );
}
