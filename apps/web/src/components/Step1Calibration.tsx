import { useEffect, useMemo, useState } from 'react';
import { m } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  MapPin,
} from 'lucide-react';
import type { CalendarMode, LeapMonthPolicy, LunarYearLeapInfo, NormalizedBirthTemporal } from '@sovana/geo-time';
import type { BirthTimeCertaintyMode, BirthTimeWindow } from '@sovana/solver';
import {
  convertLunarToSolar,
  convertSolarCivilToLunar,
  getCivilMonthDays,
  getLunarYearLeapInfo,
} from '../lib/engineBridge';
import { DEMO_PRESETS, type BirthProfileState, type InputCalendarType } from '../lib/urlState';
import { LocationAutocomplete } from './LocationAutocomplete';

interface Step1CalibrationProps {
  profile: BirthProfileState;
  temporal: NormalizedBirthTemporal;
  isLunarDivergentVnCn: boolean;
  showScholarlyXRay?: boolean;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onSelectPreset: (presetProfile: BirthProfileState) => void;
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
  onUpdateProfile,
  onSelectPreset,
  onProceedStep2,
  onSkipToStep3,
}: Step1CalibrationProps) {
  const isLunar = profile.inputCalendarType === 'lunar';

  const [dayDraft, setDayDraft] = useState(() =>
    String(isLunar ? profile.lunarDay : profile.day),
  );
  const [monthDraft, setMonthDraft] = useState(() =>
    String(isLunar ? profile.lunarMonth : profile.month),
  );
  const [yearDraft, setYearDraft] = useState(() =>
    String(isLunar ? profile.lunarYear : profile.year),
  );
  const [hourDraft, setHourDraft] = useState(() => String(profile.hour));
  const [minuteDraft, setMinuteDraft] = useState(() => String(profile.minute));
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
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
    profile.id,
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
    setHourDraft(String(profile.hour));
    setMinuteDraft(String(profile.minute));
  }, [profile.hour, profile.minute, profile.hourCertaintyMode, profile.birthTimeWindow]);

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
    onUpdateProfile({
      day: d,
      month: m,
      year: y,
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
    if (target === 'lunar') {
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
      setDayDraft(String(profile.day));
      setMonthDraft(String(profile.month));
      setYearDraft(String(profile.year));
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
        yStr = String(isLunar ? profile.lunarYear : profile.year);
        setYearDraft(yStr);
      } else {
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
        mStr = String(isLunar ? profile.lunarMonth : profile.month);
        setMonthDraft(mStr);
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
        dStr = String(isLunar ? profile.lunarDay : profile.day);
        setDayDraft(dStr);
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
      onUpdateProfile({ hour: h, id: 'custom', lockedShichenBranch: null });
    }
  }

  function handleHourBlur() {
    if (hourDraft === '') {
      setHourDraft(String(profile.hour));
      return;
    }
    const clamped = Math.min(23, Math.max(0, Number(hourDraft) || 0));
    setHourDraft(String(clamped));
    onUpdateProfile({ hour: clamped, id: 'custom', lockedShichenBranch: null });
  }

  function handleMinuteChange(raw: string) {
    const next = digitsOnly(raw, 2);
    setMinuteDraft(next);
    if (next === '') return;
    const m = Number(next);
    if (Number.isInteger(m) && m >= 0 && m <= 59) {
      onUpdateProfile({ minute: m, id: 'custom', lockedShichenBranch: null });
    }
  }

  function handleMinuteBlur() {
    if (minuteDraft === '') {
      setMinuteDraft(String(profile.minute));
      return;
    }
    const clamped = Math.min(59, Math.max(0, Number(minuteDraft) || 0));
    setMinuteDraft(String(clamped));
    onUpdateProfile({ minute: clamped, id: 'custom', lockedShichenBranch: null });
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

  const lonCorrMin = (temporal.trueSolarTime.longitudeCorrectionMs / 60_000).toFixed(1);
  const eotMin = (temporal.trueSolarTime.eotMs / 60_000).toFixed(1);
  const totalCorrMin = (temporal.trueSolarTime.totalCorrectionMs / 60_000).toFixed(1);
  const shichenGapMin = Math.round(temporal.trueSolarTime.secondsToShichenBoundary / 60);
  const termGapMin = Math.round(temporal.solarTerm.minSecondsToTermBoundary / 60);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 3 Curated Historical & Geodesic Demo Presets */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: '0.65rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <h2 className="vm-section-title" style={{ fontSize: '1.125rem' }}>
            Hồ sơ mẫu kiểm chứng lịch sử &amp; địa lý
          </h2>
          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
            Chạm 1 lần để nạp tọa độ &amp; hiệu chuẩn tức thì
          </span>
        </div>

        <div className="vm-preset-bar">
          {DEMO_PRESETS.map((preset) => {
            const isActive = profile.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`vm-preset-card ${isActive ? 'active' : ''}`}
                onClick={() => onSelectPreset(preset.profile)}
              >
                <span className="vm-preset-tag">{preset.tag}</span>
                <span className="vm-preset-title">{preset.title}</span>
                <span className="vm-preset-desc">{preset.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Step 1 Form + Live Astronomical Telemetry */}
      <div className="vm-grid-2col">
        {/* Left: Input Form */}
        <section className="vm-card" aria-labelledby="step1-form-heading">
          <div className="vm-card-header">
            <div>
              <h2 id="step1-form-heading" className="vm-section-title">
                <span className="vm-section-index">01 · </span>
                Thông Tin Khai Sinh &amp; Không Gian Lập Nghiệp
              </h2>
              <p className="vm-subtitle">
                Tra cứu lưỡng thời gian 63 tỉnh cũ, 34 tỉnh mới (2025), 696 quận/huyện, địa danh cổ &amp; 24 hải đảo.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-fullname">
                  Họ và tên / Danh xưng hồ sơ
                </label>
                <input
                  id="vm-fullname"
                  type="text"
                  className="vm-input"
                  value={profile.fullName}
                  onChange={(e) => onUpdateProfile({ fullName: e.target.value, id: 'custom' })}
                />
              </div>

              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-gender">
                  Giới tính (Âm/Dương Thuận Nghịch)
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
                  <option value="male">Nam mạng</option>
                  <option value="female">Nữ mạng</option>
                </select>
              </div>
            </div>

            {/* Solar / Lunar Calendar Toggle + Date Entry */}
            <div
              style={{
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-fine)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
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
                  <span>Hệ lịch ngày sinh</span>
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
                    <span style={{ position: 'relative', zIndex: 1 }}>Nhập Dương Lịch</span>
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
                    <span style={{ position: 'relative', zIndex: 1 }}>Nhập Âm Lịch</span>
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

            {/* 3 Birth-Time Certainty Modes (Flat hairline divider) */}
            <div
              style={{
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-fine)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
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
                  <span>Mức độ nhớ giờ sinh</span>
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
                    Không cần đoán từng phút: Bước 2 sẽ thu hẹp các khung giờ trong buổi đã chọn bằng câu hỏi thực chứng.
                  </p>
                </div>
              )}

              {profile.hourCertaintyMode === 'UNKNOWN' && (
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  Đã tắt yêu cầu nhập giờ: hệ thống sẽ đưa thẳng sang <strong>Bước 2: Định Bàn Mù 12 Lá Số</strong> để
                  đối chiếu 12 lá số ứng viên của đúng ngày sinh qua các mốc đời sống khách quan.
                </p>
              )}
            </div>

            {/* Birth Location Autocomplete */}
            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-fine)' }}>
              <LocationAutocomplete
                label="Nơi sinh (Tỉnh cũ 63 · Tỉnh mới 34 · Quận/Huyện · Địa danh cổ · Hải đảo)"
                helperTag={showScholarlyXRay ? 'WGS-84' : 'Tọa độ địa lý'}
                placeholder="Ví dụ: Sài Gòn, Hà Tây, Quận Hoàn Kiếm, Phú Quốc..."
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

            {/* Optional Current Residence / Migration Destination */}
            <LocationAutocomplete
              label={
                showScholarlyXRay
                  ? 'Nơi lập nghiệp hiện tại (Tùy chọn — Tính góc phương vị di cư Vincenty)'
                  : 'Nơi lập nghiệp hiện tại (Tùy chọn — Tính hướng di cư xa quê)'
              }
              helperTag="d ≥ 30 km"
              placeholder="Bỏ trống nếu lập nghiệp tại quê quán, hoặc nhập nơi ở hiện nay..."
              value={profile.currentLocation}
              allowEmpty={true}
              onChange={(dest) => onUpdateProfile({ currentLocation: dest, id: 'custom' })}
            />

            {/* Scholarly Policy Options */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '0.65rem',
                paddingTop: '0.75rem',
                borderTop: '1px dashed var(--border-fine)',
              }}
            >
              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-cal-mode">
                  Hệ quy chiếu Âm lịch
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
                  <option value="VN_HISTORICAL">Lịch sử VN (QĐ 121-CP)</option>
                  <option value="VN_UTC7">Việt Nam UTC+7</option>
                  <option value="CN_UTC8">Bắc Kinh UTC+8</option>
                </select>
              </div>

              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-leap-policy">
                  Quy ước Tháng Nhuận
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
                  <option value="keep">Giữ tháng gốc</option>
                  <option value="split-15">Tách ngày 15 Rằm</option>
                  <option value="next-month">Tính sang tháng sau</option>
                </select>
              </div>

              <div className="vm-field">
                <label className="vm-label" htmlFor="vm-career-cat">
                  Ngữ cảnh Đồng tượng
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

            {/* Step Navigation CTA */}
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
              <button
                type="button"
                className="vm-btn vm-btn-primary"
                disabled={Boolean(dateError)}
                onClick={onProceedStep2}
              >
                <span>
                  {profile.hourCertaintyMode === 'UNKNOWN'
                    ? 'Tiếp tục Bước 2: Định Bàn Mù 12 Lá Số'
                    : profile.hourCertaintyMode === 'TIME_WINDOW'
                      ? 'Tiếp tục Bước 2: Định Bàn Theo Khoảng Buổi'
                      : 'Tiếp tục Bước 2: Bắt Mạch Định Bàn'}
                </span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              {profile.hourCertaintyMode === 'EXACT_TIME' && (
                <button
                  type="button"
                  className="vm-btn"
                  disabled={Boolean(dateError)}
                  onClick={onSkipToStep3}
                >
                  <span>Đã chắc giờ sinh bệnh viện — Xem Luận Giải ngay</span>
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Astronomical & Historical Calibration Card */}
        <section className="vm-card" aria-labelledby="step1-telemetry-heading">
          <div className="vm-card-header">
            <div>
              <h2 id="step1-telemetry-heading" className="vm-section-title">
                <span className="vm-section-index">02 · </span>
                Giờ Mặt Trời Thật:{' '}
                <span className="mono" style={{ color: 'var(--vermilion-ink)' }}>
                  {profile.hourCertaintyMode === 'UNKNOWN'
                    ? 'Chờ định bàn 12 lá số'
                    : temporal.trueSolarTime.formattedTime}
                </span>
              </h2>
              <p className="vm-subtitle">
                {profile.hourCertaintyMode === 'UNKNOWN' ? (
                  <>
                    Ngày đã khóa · Tiết khí: <strong>{temporal.solarTerm.termNameVi}</strong> (sẽ chốt canh giờ tại Bước 2)
                  </>
                ) : (
                  <>
                    Canh giờ thực tế: <strong>Giờ {temporal.trueSolarTime.shichenBranchVi}</strong> · Tiết khí:{' '}
                    <strong>{temporal.solarTerm.termNameVi}</strong>
                  </>
                )}
              </p>
            </div>
            {showScholarlyXRay ? (
              <span className="sovana-badge">
                <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>JPL DE440s</span>
              </span>
            ) : (
              <span className="vm-badge vm-badge-vermilion">
                <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Thiên văn Thực</span>
              </span>
            )}
          </div>

          {/* Boundary Uncertainty Envelope Alert */}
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
                <span>Biên độ ranh giới giờ sinh cận kề</span>
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                {temporal.uncertainty.isShichenBoundaryAmbiguous && (
                  <span>
                    Giờ Mặt Trời Thật cách ranh giới chuyển Canh giờ chỉ <strong>{shichenGapMin} phút</strong> (&le; 15 phút).{' '}
                  </span>
                )}
                {temporal.uncertainty.isSolarTermBoundaryAmbiguous && (
                  <span>
                    Thời điểm sinh cách ranh giới giao Tiết khí chỉ <strong>{termGapMin} phút</strong> (&le; 10 phút).{' '}
                  </span>
                )}
                {temporal.uncertainty.isContestedTimezone && (
                  <span>Giai đoạn chuyển giao múi giờ lịch sử 1945–1954. </span>
                )}
                Hệ thống khuyến nghị thực hiện <strong>Bước 2: Bắt Mạch Định Bàn</strong> để khóa chính xác lá số ứng viên.
              </div>
            </div>
          )}

          {/* Calibration Breakdown Rows */}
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
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  color: 'var(--ink-deep)',
                }}
              >
                <span>1. Hiệu chuẩn Múi giờ Lịch sử Việt Nam</span>
                <span className="vm-badge vm-badge-vermilion">{temporal.timezone.utcOffsetLabel}</span>
              </dt>
              <dd style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                {showScholarlyXRay && (
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
                    Chế độ: {temporal.timezone.regimeId} ({temporal.timezone.zoneId})
                  </div>
                )}
                <div>{temporal.timezone.historicalNote}</div>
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
                <span>
                  {showScholarlyXRay
                    ? '2. Độ lệch Kinh tuyến & Phương trình Thời gian Meeus'
                    : '2. Hiệu chỉnh Kinh độ Nơi sinh & Giờ Mặt Trời'}
                </span>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--ink-deep)' }}>
                  {Number(totalCorrMin) >= 0 ? `+${totalCorrMin}` : totalCorrMin} phút
                </span>
              </dt>
              <dd style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                {showScholarlyXRay ? (
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    Kinh độ {temporal.location.lon.toFixed(4)}°E: {lonCorrMin} phút · Phương trình thời gian: {eotMin} phút
                  </span>
                ) : (
                  <span>
                    Quy đổi từ giờ đồng hồ hành chính sang giờ Mặt Trời mọc tại nơi sinh ({temporal.location.lon.toFixed(2)}° Đông).
                  </span>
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
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  color: 'var(--ink-deep)',
                }}
              >
                <span>
                  {showScholarlyXRay
                    ? '3. Đối chiếu Âm lịch Sóc Vọng JPL (VN vs Bắc Kinh)'
                    : '3. Đối chiếu Âm lịch Việt Nam & Bắc Kinh'}
                </span>
                {isLunarDivergentVnCn ? (
                  <span className="vm-badge vm-badge-gold">Khác biệt Lịch VN / CN</span>
                ) : (
                  <span className="vm-badge vm-badge-consensus">Đồng nhất Âm lịch</span>
                )}
              </dt>
              <dd
                className="mono"
                style={{
                  margin: '0.35rem 0 0',
                  fontSize: '0.75rem',
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.6,
                }}
              >
                <div>
                  Âm lịch VN (UTC+7): Ngày {temporal.lunarVn.lunarDay}/{temporal.lunarVn.lunarMonth}
                  {temporal.lunarVn.isLeapMonth ? ' Nhuận' : ''}/{temporal.lunarVn.lunarYear}
                </div>
                <div>
                  Âm lịch CN (UTC+8): Ngày {temporal.lunarCn.lunarDay}/{temporal.lunarCn.lunarMonth}
                  {temporal.lunarCn.isLeapMonth ? ' Nhuận' : ''}/{temporal.lunarCn.lunarYear}
                </div>
              </dd>
            </div>
          </dl>

          {/* Migration Azimuth Summary */}
          {temporal.migration && (
            <div className="vm-callout vm-callout-gold" style={{ marginTop: '0.5rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <MapPin size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {showScholarlyXRay
                      ? '4. Vector Di cư Trắc địa WGS-84 Vincenty'
                      : '4. Hướng Di cư & Nơi Lập Nghiệp'}
                  </span>
                </span>
                <span className="vm-badge vm-badge-gold">
                  {(temporal.migration.distanceMeters / 1000).toFixed(1)} km · {temporal.migration.forwardAzimuthDeg.toFixed(1)}°
                </span>
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)', marginTop: '0.35rem' }}>
                {temporal.migration.isSignificantMigration ? (
                  <>
                    Di chuyển xa quê (&ge; 30 km) chiếu thẳng vào phương vị{' '}
                    <strong>Cung {temporal.migration.palaceBranchVi}</strong> trên bàn 12 cung.
                    {temporal.migration.isSectorBoundaryAmbiguous && (
                      <span> (Lưu ý: góc phương vị nằm sát ranh giới quạt 30°).</span>
                    )}
                  </>
                ) : (
                  <>Khoảng cách &lt; 30 km — vẫn thuộc trường khí bản quán nơi sinh.</>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
