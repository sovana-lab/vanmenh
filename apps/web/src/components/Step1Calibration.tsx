import { useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Compass,
  MapPin,
  Stamp,
} from 'lucide-react';
import type { CalendarMode, LeapMonthPolicy, LunarYearLeapInfo, NormalizedBirthTemporal } from '@sovana/geo-time';
import type { BirthTimeCertaintyMode, BirthTimeWindow } from '@sovana/solver';
import {
  convertLunarToSolar,
  convertSolarCivilToLunar,
  getCivilMonthDays,
  getLunarYearLeapInfo,
} from '../lib/engineBridge';
import { sacredAudio } from '../lib/sacredAudio';
import { DEMO_PRESETS, type BirthProfileState, type InputCalendarType } from '../lib/urlState';
import { LocationAutocomplete } from './LocationAutocomplete';

interface Step1CalibrationProps {
  profile: BirthProfileState;
  temporal: NormalizedBirthTemporal;
  isLunarDivergentVnCn: boolean;
  showScholarlyXRay?: boolean;
  showChartPreview?: boolean;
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

function digitsOnly(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function resolveEffectiveLunarMode(
  lunarYear: number,
  lunarMonth: number,
  calendarMode: CalendarMode,
  location: string,
): 'VN_UTC7' | 'CN_UTC8' {
  if (calendarMode === 'CN_UTC8') return 'CN_UTC8';
  if (calendarMode === 'VN_UTC7') return 'VN_UTC7';
  try {
    const probe = convertLunarToSolar({
      lunarYear,
      lunarMonth,
      lunarDay: 1,
      isLeapMonth: false,
      calendarMode,
      location: location.trim() || 'Hà Nội',
    });
    return probe.effectiveLunarCalendar;
  } catch {
    return 'VN_UTC7';
  }
}

function safeGetLunarLeapInfo(
  lunarYear: number,
  lunarMonth: number,
  calendarMode: CalendarMode,
  location: string,
): LunarYearLeapInfo | null {
  if (!Number.isInteger(lunarYear) || lunarYear < 1899 || lunarYear > 2100) {
    return null;
  }
  try {
    const effMode = resolveEffectiveLunarMode(lunarYear, lunarMonth, calendarMode, location);
    return getLunarYearLeapInfo(lunarYear, effMode);
  } catch {
    return null;
  }
}

export function Step1Calibration({
  profile,
  temporal,
  isLunarDivergentVnCn,
  showScholarlyXRay = false,
  showChartPreview = false,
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
  const [sealHoldPct, setSealHoldPct] = useState(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartMsRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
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
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasBirthDate) {
      setDayDraft('');
      setMonthDraft('');
      setYearDraft('');
      setDateError(null);
      return;
    }
    if (profile.inputCalendarType === 'lunar') {
      setDayDraft(String(profile.lunarDay));
      setMonthDraft(String(profile.lunarMonth));
      setYearDraft(String(profile.lunarYear));
    } else {
      setDayDraft(String(profile.day));
      setMonthDraft(String(profile.month));
      setYearDraft(String(profile.year));
    }
    setDateError(null);
  }, [
    hasBirthDate,
    profile.inputCalendarType,
    profile.day,
    profile.month,
    profile.year,
    profile.lunarDay,
    profile.lunarMonth,
    profile.lunarYear,
    profile.lunarIsLeapMonth,
  ]);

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
  const activeLeapInfo = useMemo(() => {
    if (!isLunar) return null;
    if (yearDraft.length !== 4 || !Number.isInteger(parsedLunarYear)) return null;
    const probeMonth =
      Number.isInteger(parsedLunarMonth) && parsedLunarMonth >= 1 && parsedLunarMonth <= 12
        ? parsedLunarMonth
        : 1;
    return safeGetLunarLeapInfo(
      parsedLunarYear,
      probeMonth,
      profile.calendarMode,
      profile.birthLocation,
    );
  }, [
    isLunar,
    yearDraft.length,
    parsedLunarYear,
    parsedLunarMonth,
    profile.calendarMode,
    profile.birthLocation,
  ]);

  const isLeapCheckboxEnabled = Boolean(
    isLunar &&
      activeLeapInfo &&
      Number.isInteger(parsedLunarMonth) &&
      activeLeapInfo.leapMonth === parsedLunarMonth,
  );

  function validateAndCommitSolar(
    dStr: string,
    mStr: string,
    yStr: string,
  ): boolean {
    if (dStr === '' || mStr === '' || yStr.length < 4) {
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
      setDateError('Năm sinh Dương lịch hợp lệ phải nằm trong khoảng 1900–2100.');
      return false;
    }
    if (!Number.isInteger(m) || m < 1 || m > 12) {
      setDateError('Tháng sinh hợp lệ phải từ 1 đến 12.');
      return false;
    }

    const maxDays = getCivilMonthDays(y, m);
    if (!Number.isInteger(d) || d < 1 || d > maxDays) {
      setDateError(
        `Ngày ${d}/${m}/${y} không tồn tại trong Dương lịch (Tháng ${m}/${y} chỉ có ${maxDays} ngày).`,
      );
      return false;
    }

    setDateError(null);
    let syncedLunar: Partial<BirthProfileState> = {};
    try {
      const conv = convertSolarCivilToLunar(
        y,
        m,
        d,
        profile.calendarMode,
        profile.birthLocation,
        profile.leapMonthPolicy,
      );
      syncedLunar = {
        lunarYear: conv.lunarYear,
        lunarMonth: conv.lunarMonth,
        lunarDay: conv.lunarDay,
        lunarIsLeapMonth: conv.isLeapMonth,
      };
    } catch {
      // Fallback to civil components if out of range
    }
    sacredAudio.playBronzeDetent();
    onUpdateProfile({
      day: d,
      month: m,
      year: y,
      ...syncedLunar,
      hasBirthDate: true,
      id: 'custom',
      lockedShichenBranch: null,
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

    if (!Number.isInteger(ly) || ly < 1899 || ly > 2100) {
      setDateError('Năm Âm lịch hỗ trợ tra cứu trong khoảng 1900–2100.');
      return false;
    }
    if (!Number.isInteger(lm) || lm < 1 || lm > 12) {
      setDateError('Tháng Âm lịch hợp lệ phải từ 1 đến 12.');
      return false;
    }

    const info = safeGetLunarLeapInfo(ly, lm, calMode, loc);
    if (!info) {
      setDateError(`Năm Âm lịch ${ly} nằm ngoài phạm vi lịch thiên văn.`);
      return false;
    }

    const allowLeap = info.leapMonth === lm;
    const effectiveLeap = allowLeap ? wantLeap : false;
    const monthMeta = info.months.find(
      (item) => item.lunarMonth === lm && item.isLeapMonth === effectiveLeap,
    );

    if (!monthMeta) {
      setDateError(`Không tìm thấy tháng ${lm} năm ${ly} Âm lịch.`);
      return false;
    }

    if (!Number.isInteger(ld) || ld < 1 || ld > monthMeta.lengthDays) {
      setDateError(
        `Ngày ${ld} tháng ${lm}${effectiveLeap ? ' Nhuận' : ''} năm ${ly} Âm lịch không hợp lệ (tháng này chỉ có ${monthMeta.lengthDays} ngày).`,
      );
      return false;
    }

    try {
      const converted = convertLunarToSolar({
        lunarYear: ly,
        lunarMonth: lm,
        lunarDay: ld,
        isLeapMonth: effectiveLeap,
        calendarMode: calMode,
        location: loc.trim() || 'Hà Nội',
      });

      if (converted.year < 1900 || converted.year > 2100) {
        setDateError('Ngày Dương lịch quy đổi vượt ngoài phạm vi 1900–2100.');
        return false;
      }

      setDateError(null);
      onUpdateProfile({
        inputCalendarType: 'lunar',
        lunarYear: ly,
        lunarMonth: lm,
        lunarDay: ld,
        lunarIsLeapMonth: effectiveLeap,
        year: converted.year,
        month: converted.month,
        day: converted.day,
        hasBirthDate: true,
        id: 'custom',
        lockedShichenBranch: null,
      });
      return true;
    } catch {
      setDateError(
        `Không thể quy đổi ngày ${ld}/${lm}${effectiveLeap ? ' Nhuận' : ''}/${ly} Âm lịch.`,
      );
      return false;
    }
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
      const lunar = convertSolarCivilToLunar(
        profile.year,
        profile.month,
        profile.day,
        profile.calendarMode,
        profile.birthLocation,
        profile.leapMonthPolicy,
      );
      setDayDraft(String(lunar.lunarDay));
      setMonthDraft(String(lunar.lunarMonth));
      setYearDraft(String(lunar.lunarYear));
      setDateError(null);
      onUpdateProfile({
        inputCalendarType: 'lunar',
        lunarYear: lunar.lunarYear,
        lunarMonth: lunar.lunarMonth,
        lunarDay: lunar.lunarDay,
        lunarIsLeapMonth: lunar.isLeapMonth,
      });
    } else {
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
      validateAndCommitLunar(next, monthDraft, yearDraft, profile.lunarIsLeapMonth);
    } else {
      validateAndCommitSolar(next, monthDraft, yearDraft);
    }
  }

  function handleMonthChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setMonthDraft(next);
    if (isLunar) {
      const lm = Number(next);
      const nextLeap =
        activeLeapInfo && Number.isInteger(lm) && activeLeapInfo.leapMonth === lm
          ? profile.lunarIsLeapMonth
          : false;
      if (nextLeap !== profile.lunarIsLeapMonth) {
        onUpdateProfile({ lunarIsLeapMonth: false });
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
      const ly = Number(next);
      const lm = Number(monthDraft);
      const info =
        next.length === 4 && Number.isInteger(ly)
          ? safeGetLunarLeapInfo(
              ly,
              Number.isInteger(lm) && lm >= 1 && lm <= 12 ? lm : 1,
              profile.calendarMode,
              profile.birthLocation,
            )
          : null;
      const nextLeap =
        info && Number.isInteger(lm) && info.leapMonth === lm ? profile.lunarIsLeapMonth : false;
      if (nextLeap !== profile.lunarIsLeapMonth) {
        onUpdateProfile({ lunarIsLeapMonth: false });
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
      validateAndCommitLunar(dStr, mStr, yStr, profile.lunarIsLeapMonth);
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
      onUpdateProfile({ hour: h, hasBirthTime: true, id: 'custom', lockedShichenBranch: null });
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
    onUpdateProfile({ hour: clamped, hasBirthTime: true, id: 'custom', lockedShichenBranch: null });
  }

  function handleMinuteChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setMinuteDraft(next);
    if (next === '') return;
    const m = Number(next);
    if (Number.isInteger(m) && m >= 0 && m <= 59) {
      onUpdateProfile({ minute: m, hasBirthTime: true, id: 'custom', lockedShichenBranch: null });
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
    onUpdateProfile({ minute: clamped, hasBirthTime: true, id: 'custom', lockedShichenBranch: null });
  }

  function handleCertaintyModeChange(mode: BirthTimeCertaintyMode) {
    if (mode === 'EXACT_TIME') {
      onUpdateProfile({
        hourCertaintyMode: 'EXACT_TIME',
        lockedShichenBranch: null,
        id: 'custom',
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
        id: 'custom',
      });
    } else {
      onUpdateProfile({
        hourCertaintyMode: 'UNKNOWN',
        hour: 12,
        minute: 0,
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
        id: 'custom',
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
      id: 'custom',
    });
  }

  function handleSubmitStep(target: 2 | 3) {
    if (dateError) return;
    if (!hasBirthDate) {
      const ok = isLunar
        ? validateAndCommitLunar(dayDraft, monthDraft, yearDraft, profile.lunarIsLeapMonth)
        : validateAndCommitSolar(dayDraft, monthDraft, yearDraft);
      if (!ok) {
        setDateError('Vui lòng nhập ngày, tháng và năm sinh của bạn (hoặc bấm chọn một hồ sơ mẫu bên dưới).');
        const targetId =
          dayDraft === '' ? 'vm-day' : monthDraft === '' ? 'vm-month' : 'vm-year';
        document.getElementById(targetId)?.focus();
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
  const lonCorrMin = (temporal.trueSolarTime.longitudeCorrectionMs / 60_000).toFixed(1);
  const eotMin = (temporal.trueSolarTime.eotMs / 60_000).toFixed(1);
  const totalCorrMin = (temporal.trueSolarTime.totalCorrectionMs / 60_000).toFixed(1);
  const shichenGapMin = Math.round(temporal.trueSolarTime.secondsToShichenBoundary / 60);
  const termGapMin = Math.round(temporal.solarTerm.minSecondsToTermBoundary / 60);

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

  const beat1Done = Boolean(profile.fullName.trim() || hasBirthDate);
  const beat2Done = hasBirthDate;
  const beat3Done = hasBirthDate && (profile.hourCertaintyMode !== 'EXACT_TIME' || hasBirthTime);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {/* Main Two-Column Sacred Lacquer Calibration Tray + Real-Time Solar Telemetry */}
      <div className="vm-grid-2col">
        {/* Left: Input Form */}
        <section
          className="vm-card"
          aria-labelledby="step1-form-heading"
          style={{ padding: '1rem 1.35rem' }}
        >
          <div
            className="vm-card-header"
            style={{ paddingBottom: '0.55rem', marginBottom: '0.65rem', alignItems: 'center' }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                <span className={`vm-badge ${beat1Done ? 'vm-badge-gold' : ''}`}>Nhịp I: Danh xưng</span>
                <span className={`vm-badge ${beat2Done ? 'vm-badge-gold' : ''}`}>Nhịp II: Ngày sinh</span>
                <span className={`vm-badge ${beat3Done ? 'vm-badge-vermilion' : ''}`}>Nhịp III: Ấn Mệnh</span>
              </div>
              <h2 id="step1-form-heading" className="vm-section-title" style={{ fontSize: '1.35rem' }}>
                Khắc Thông Tin Ngày Giờ Sinh
              </h2>
            </div>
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
                <span>Sảnh 3D</span>
              </button>
            )}
          </div>

          <form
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
                  placeholder="Nhập họ tên hoặc tên gọi (tùy chọn)"
                  value={profile.fullName}
                  onChange={(e) => onUpdateProfile({ fullName: e.target.value, id: 'custom' })}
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
                  onChange={(e) =>
                    onUpdateProfile({
                      gender: e.target.value === 'female' ? 'female' : 'male',
                      id: 'custom',
                    })
                  }
                >
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                </select>
              </div>
            </div>

            {/* Solar / Lunar Calendar Toggle + Date Entry */}
            <div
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
                  <Calendar size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>Loại lịch</span>
                </span>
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
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.55rem' }}>
                <div className="vm-field">
                  <label className="vm-label" htmlFor="vm-day">
                    {isLunar ? 'Ngày ÂL' : 'Ngày DL'}
                  </label>
                  <input
                    id="vm-day"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="Ngày"
                    className="vm-input mono"
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'vm-date-error' : undefined}
                    value={dayDraft}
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
                    placeholder="Tháng"
                    className="vm-input mono"
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'vm-date-error' : undefined}
                    value={monthDraft}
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
                    placeholder="Năm"
                    className="vm-input mono"
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'vm-date-error' : undefined}
                    value={yearDraft}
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
                      checked={isLeapCheckboxEnabled && profile.lunarIsLeapMonth}
                      disabled={!isLeapCheckboxEnabled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        validateAndCommitLunar(dayDraft, monthDraft, yearDraft, checked);
                      }}
                    />
                    <span>
                      Tháng Nhuận
                      {activeLeapInfo
                        ? isLeapCheckboxEnabled
                          ? ` (Năm ${activeLeapInfo.lunarYear} có nhuận tháng ${activeLeapInfo.leapMonth})`
                          : activeLeapInfo.leapMonth
                            ? ` (Năm ${activeLeapInfo.lunarYear} chỉ nhuận tháng ${activeLeapInfo.leapMonth})`
                            : ` (Năm ${activeLeapInfo.lunarYear} không nhuận)`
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
                  className="vm-tab-list"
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
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.55rem' }}>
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
                      onChange={(e) => handleMinuteChange(e.target.value)}
                      onBlur={handleMinuteBlur}
                    />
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
            <div style={{ paddingTop: '0.55rem', borderTop: '1px solid var(--border-fine)' }}>
              <LocationAutocomplete
                label="Nơi sinh"
                helperTag={showScholarlyXRay ? 'WGS-84' : 'Tỉnh / Quận'}
                placeholder="Ví dụ: Hà Nội, Sài Gòn, Đà Nẵng..."
                value={profile.birthLocation}
                onChange={(loc) => {
                  if (isLunar && !dateError) {
                    onUpdateProfile({ birthLocation: loc, id: 'custom' });
                    validateAndCommitLunar(
                      dayDraft,
                      monthDraft,
                      yearDraft,
                      profile.lunarIsLeapMonth,
                      profile.calendarMode,
                      loc,
                    );
                  } else {
                    onUpdateProfile({ birthLocation: loc, id: 'custom' });
                  }
                }}
              />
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
                    onChange={(dest) => onUpdateProfile({ currentLocation: dest, id: 'custom' })}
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
                        style={{ fontSize: '0.875rem' }}
                        value={profile.calendarMode}
                        onChange={(e) => {
                          const nextMode = e.target.value as CalendarMode;
                          onUpdateProfile({ calendarMode: nextMode });
                          if (isLunar && !dateError) {
                            validateAndCommitLunar(
                              dayDraft,
                              monthDraft,
                              yearDraft,
                              profile.lunarIsLeapMonth,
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
                        style={{ fontSize: '0.875rem' }}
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
                        style={{ fontSize: '0.875rem' }}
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
                ) : profile.hourCertaintyMode === 'UNKNOWN' ? (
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

          {!hasBirthDate ? (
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
                {isLunarDivergentVnCn ? (
                  <span className="vm-badge vm-badge-gold">Khác giữa lịch VN &amp; TQ</span>
                ) : (
                  <span className="vm-badge vm-badge-consensus">Âm lịch {temporal.lunarActive.lunarYear}</span>
                )}
              </dt>
              <dd style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                <div>
                  Ngày <strong>{temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}</strong>
                  {temporal.lunarActive.isLeapMonth ? ' nhuận' : ''}/{temporal.lunarActive.lunarYear} · Tiết{' '}
                  <strong>{temporal.solarTerm.termNameVi}</strong>
                </div>
                {(isLunarDivergentVnCn || showScholarlyXRay) && (
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                    Lịch VN (UTC+7): {temporal.lunarVn.lunarDay}/{temporal.lunarVn.lunarMonth}
                    {temporal.lunarVn.isLeapMonth ? ' Nhuận' : ''}/{temporal.lunarVn.lunarYear} · Lịch Bắc Kinh (UTC+8):{' '}
                    {temporal.lunarCn.lunarDay}/{temporal.lunarCn.lunarMonth}
                    {temporal.lunarCn.isLeapMonth ? ' Nhuận' : ''}/{temporal.lunarCn.lunarYear}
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

      {/* Compact Sample Presets Strip + Optional Chart Peek (Below the Fold on Mobile) */}
      <div className="vm-preset-strip">
        <div className="vm-preset-pills">
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
            Xem thử nhanh hồ sơ mẫu:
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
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
              aria-expanded={showChartPreview}
              onClick={onToggleChartPreview}
            >
              <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{showChartPreview ? 'Thu gọn biểu đồ 12 cung' : 'Xem trước biểu đồ 12 cung'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
