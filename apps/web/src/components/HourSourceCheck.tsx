import { useEffect, useRef, useState } from 'react';
import { fetchChartBundle, toBirthInputPayload } from '../lib/apiClient';
import { isValidCivilDate } from '../lib/constants';
import type { BirthProfileState } from '../lib/urlState';
import type { WebFullBundle } from '../types/viewModels';
import {
  compareCandidateBirthTimes,
  type CandidatePalaceName,
  type CandidatePalaceSide,
  type CandidateTimeComparisonResult,
} from './plain-reading/candidateBirthTimeComparison';

export interface HourSourceCheckProps {
  profile: BirthProfileState;
  bundle?: WebFullBundle | null;
  onChange: (patch: Partial<BirthProfileState>) => void;
  onRead: () => void;
  onOpenBayesianRectification?: () => void;
}

type SourceChoice = 'record' | 'family' | null;
type ComparisonState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'error'; message: string; boundarySuggestion?: { targetFrom: string; targetTo: string } | null }
  | { phase: 'ready'; result: Extract<CandidateTimeComparisonResult, { status: 'ok' }>; firstLabel: string; secondLabel: string; firstTime: string; secondTime: string };
const SEGMENTS = [
  { name: 'Tý', start: 0, end: 59, late: false },
  { name: 'Sửu', start: 60, end: 179, late: false },
  { name: 'Dần', start: 180, end: 299, late: false },
  { name: 'Mão', start: 300, end: 419, late: false },
  { name: 'Thìn', start: 420, end: 539, late: false },
  { name: 'Tỵ', start: 540, end: 659, late: false },
  { name: 'Ngọ', start: 660, end: 779, late: false },
  { name: 'Mùi', start: 780, end: 899, late: false },
  { name: 'Thân', start: 900, end: 1019, late: false },
  { name: 'Dậu', start: 1020, end: 1139, late: false },
  { name: 'Tuất', start: 1140, end: 1259, late: false },
  { name: 'Hợi', start: 1260, end: 1379, late: false },
  { name: 'Tý', start: 1380, end: 1439, late: true },
];
const parseTime = (value: string): number | null => {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h <= 23 && m <= 59 ? h * 60 + m : null;
};
const fmt = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const pad2 = (n: number) => String(n).padStart(2, '0');
const shiftAwayFromBoundary20m = (minutes: number): number => {
  const phase = ((minutes % 120) + 120) % 120;
  const delta = phase >= 60 || phase === 0 ? 20 : -20;
  return (minutes + delta + 1440) % 1440;
};
const shichenBoundaryDistance = (minutes: number): number => {
  const phase = ((minutes % 120) + 120) % 120;
  return Math.min(Math.abs(phase - 60), phase, 120 - phase);
};
const resolveMidCanhTargets = (
  rangeStart: number,
  rangeEnd: number,
  firstUncertain: boolean,
  secondUncertain: boolean,
  isOvernight: boolean,
): { targetFrom: string; targetTo: string } => {
  let nextFrom = firstUncertain ? shiftAwayFromBoundary20m(rangeStart) : rangeStart;
  let nextTo = secondUncertain ? shiftAwayFromBoundary20m(rangeEnd) : rangeEnd;

  if (isOvernight) {
    if (firstUncertain && nextFrom > nextTo && nextFrom < 18 * 60) {
      nextFrom = (rangeStart + 20) % 1440;
    }
    if (secondUncertain && nextFrom > nextTo && nextTo > 6 * 60) {
      nextTo = (rangeEnd - 20 + 1440) % 1440;
    }
  }

  if (nextFrom === nextTo) {
    if (firstUncertain) {
      const candidates = [
        (rangeStart - 20 + 1440) % 1440,
        (rangeStart + 20) % 1440,
        (rangeStart - 40 + 1440) % 1440,
        (rangeStart + 40) % 1440,
      ];
      nextFrom =
        candidates.find((c) => c !== nextTo && shichenBoundaryDistance(c) >= 20) ??
        candidates.find((c) => c !== nextTo) ??
        nextFrom;
    } else if (secondUncertain) {
      const candidates = [
        (rangeEnd + 20) % 1440,
        (rangeEnd - 20 + 1440) % 1440,
        (rangeEnd + 40) % 1440,
        (rangeEnd - 40 + 1440) % 1440,
      ];
      nextTo =
        candidates.find((c) => c !== nextFrom && shichenBoundaryDistance(c) >= 20) ??
        candidates.find((c) => c !== nextFrom) ??
        nextTo;
    }
  }

  return { targetFrom: fmt(nextFrom), targetTo: fmt(nextTo) };
};
const ROW_TEST_IDS: Record<CandidatePalaceName, string> = {
  'Mệnh': 'candidate-row-menh',
  'Thân': 'candidate-row-than',
  'Quan Lộc': 'candidate-row-quan-loc',
  'Phu Thê': 'candidate-row-phu-the',
};
const formatSourceWithSection = (source: string, section: string): string => {
  if (!section) return source;
  const bareSection = section.replace(/^(?:I|II|III|IV)\./i, '');
  if (source.includes(section) || (bareSection && source.includes(bareSection))) {
    return source;
  }
  return `${source}, mục ${section}`;
};
const lateConvention = (bundle: WebFullBundle) => {
  const policy = bundle.temporal?.inputEcho?.lateZiPolicy;
  if (policy === 'next-day') return 'tính sang ngày tiếp theo';
  if (policy === 'current-day') return 'giữ ngày sinh';
  return null;
};
const isCivilLateZi = (bundle: WebFullBundle, branch: string): boolean => {
  const civilTime = bundle.temporal?.civilTime as
    | (NonNullable<WebFullBundle['temporal']['civilTime']> & { isLateZi?: boolean; hour?: number })
    | undefined;
  if (typeof civilTime?.isLateZi === 'boolean') return civilTime.isLateZi;
  if (typeof civilTime?.hour === 'number') return civilTime.hour === 23 && branch === 'Tý';
  const formattedMatch = /^(\d{2}):/.exec(civilTime?.formattedTime ?? '');
  if (formattedMatch) return Number(formattedMatch[1]) === 23 && branch === 'Tý';
  const isoMatch = /T(\d{2}):/.exec(bundle.temporal?.inputEcho?.isoWallClock ?? '');
  if (isoMatch) return Number(isoMatch[1]) === 23 && branch === 'Tý';
  return false;
};
const engineSideLabel = (bundle: WebFullBundle): string | null => {
  const trueSolar = bundle.temporal?.timeMode === 'true-solar';
  const branch = trueSolar
    ? bundle.temporal?.trueSolarTime?.shichenBranchVi
    : (bundle.temporal?.civilTime?.shichenBranchVi ?? bundle.temporal?.trueSolarTime?.shichenBranchVi ?? bundle.bazi?.pillars?.[3]?.branchVi);
  if (!branch) return null;
  const late = trueSolar
    ? bundle.temporal?.trueSolarTime?.isLateZi === true
    : isCivilLateZi(bundle, branch);
  const convention = late ? lateConvention(bundle) : null;
  if (late && !convention) return null;
  return `canh ${branch} (${trueSolar ? 'giờ Mặt Trời thật' : 'giờ đồng hồ'}${late ? `, Tý muộn theo quy ước ${convention}` : ''})`;
};
const hasEngineUncertainty = (bundle: WebFullBundle) => {
  const u = bundle.temporal?.uncertainty;
  return u?.isBoundaryAmbiguous === true || u?.isShichenBoundaryAmbiguous === true;
};
const sanitizedHypotheticalBase = (profile: BirthProfileState) => {
  const { id: _id, ...payload } = toBirthInputPayload(profile);
  return {
    ...payload,
    name: '',
    currentLocation: '',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    birthTimeMode: 'EXACT_TIME' as const,
  };
};
const evidenceStatusVi = (status: 'same' | 'differs' | 'missing') =>
  status === 'same' ? 'Giống nhau' : status === 'differs' ? 'Khác nhau' : 'Thiếu dữ liệu';
export function HourSourceCheck({
  profile,
  bundle,
  onChange,
  onRead,
  onOpenBayesianRectification,
}: HourSourceCheckProps) {
  const [choice, setChoice] = useState<SourceChoice>(null);
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const [lateZi, setLateZi] = useState<'' | 'current-day' | 'next-day'>('');
  const [rangeFrom, setRangeFrom] = useState('');
  const [rangeTo, setRangeTo] = useState('');
  const [comparison, setComparison] = useState<ComparisonState>({ phase: 'idle' });
  const [error, setError] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);
  const rangeStart = parseTime(rangeFrom);
  const rangeEnd = parseTime(rangeTo);
  const bothEndpoints = rangeFrom !== '' && rangeTo !== '';
  const isOvernightRange =
    bothEndpoints &&
    rangeStart !== null &&
    rangeEnd !== null &&
    rangeStart > rangeEnd &&
    rangeStart >= 18 * 60 &&
    rangeEnd <= 6 * 60;
  const rangeInvalid =
    bothEndpoints &&
    (rangeStart === null || rangeEnd === null || (rangeStart > rangeEnd && !isOvernightRange));
  const rangeEqual = bothEndpoints && rangeStart !== null && rangeEnd !== null && rangeStart === rangeEnd;
  const confirmedDate = profile.hasBirthDate === true && isValidCivilDate(profile.year, profile.month, profile.day);
  const canCompare = confirmedDate && rangeStart !== null && rangeEnd !== null && !rangeInvalid && !rangeEqual;
  const rangeOverlaps = (() => {
    if (rangeInvalid || rangeStart === null || rangeEnd === null) return [];
    const sliceWindow = (winStart: number, winEnd: number, postMidnight: boolean) =>
      SEGMENTS.map((s) => ({
        ...s,
        postMidnight,
        overlapStart: Math.max(winStart, s.start),
        overlapEnd: Math.min(winEnd, s.end),
      })).filter((s) => s.overlapStart <= s.overlapEnd);
    if (isOvernightRange) {
      return [...sliceWindow(rangeStart, 1439, false), ...sliceWindow(0, rangeEnd, true)];
    }
    return rangeStart <= rangeEnd ? sliceWindow(rangeStart, rangeEnd, false) : [];
  })();
  const activeLunar =
    bundle?.temporal?.lunarActive ??
    (profile.lunarYear > 0 && profile.lunarMonth > 0 && profile.lunarDay > 0
      ? {
          lunarDay: profile.lunarDay,
          lunarMonth: profile.lunarMonth,
          lunarYear: profile.lunarYear,
          isLeapMonth: profile.lunarIsLeapMonth,
        }
      : null);
  const solarTermName = bundle?.temporal?.solarTerm?.termNameVi;
  const showRecordLateZiWarning =
    hour !== '' && (Number(hour) === 23 || (profile.timeMode === 'true-solar' && Number(hour) === 22));
  const showFamilyLateZiWarning =
    rangeFrom.startsWith('23:') ||
    rangeTo.startsWith('23:') ||
    isOvernightRange ||
    (profile.timeMode === 'true-solar' && (rangeFrom.startsWith('22:') || rangeTo.startsWith('22:')));
  const comparisonKey = JSON.stringify({
    rangeFrom, rangeTo, hasBirthDate: profile.hasBirthDate, year: profile.year, month: profile.month, day: profile.day,
    birthLocation: profile.birthLocation, gender: profile.gender, calendarMode: profile.calendarMode,
    leapMonthPolicy: profile.leapMonthPolicy, lateZiPolicy: profile.lateZiPolicy, timeMode: profile.timeMode,
    activeSilo: profile.activeSilo, targetYear: profile.targetYear, hourCertaintyMode: profile.hourCertaintyMode,
    birthTimeWindow: profile.birthTimeWindow, careerCategory: profile.careerCategory,
  });
  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    runIdRef.current += 1;
    setComparison({ phase: 'idle' });
  }, [comparisonKey]);
  useEffect(() => () => {
    abortRef.current?.abort();
    runIdRef.current += 1;
  }, []);
  const compareSamples = async () => {
    if (!canCompare || rangeStart === null || rangeEnd === null || abortRef.current) return;
    const usesLateZi = rangeFrom.startsWith('23:') || rangeTo.startsWith('23:');
    if (usesLateZi && profile.lateZiPolicy !== 'next-day' && profile.lateZiPolicy !== 'current-day') {
      setComparison({ phase: 'error', message: 'Không thể so sánh: cần quy ước Tý muộn rõ ràng trước khi tính.' });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = ++runIdRef.current;
    setComparison({ phase: 'loading' });
    const inquiryNowMs = Date.now();
    const base = sanitizedHypotheticalBase(profile);
    const fetchAt = (sampleTime: string) => {
      const [hour, minute] = sampleTime.split(':').map(Number);
      return fetchChartBundle({
        birthInput: { ...base, hour, minute },
        inquiryNowMs,
      }, controller.signal);
    };
    try {
      const [firstBundle, secondBundle] = await Promise.all([fetchAt(rangeFrom), fetchAt(rangeTo)]);
      if (controller.signal.aborted || runId !== runIdRef.current) return;
      const firstUncertain = hasEngineUncertainty(firstBundle);
      const secondUncertain = hasEngineUncertainty(secondBundle);
      if (firstUncertain || secondUncertain) {
        const uncertainTimes = [firstUncertain ? rangeFrom : null, secondUncertain ? rangeTo : null]
          .filter(Boolean)
          .join(' và ');
        const boundarySuggestion = resolveMidCanhTargets(
          rangeStart,
          rangeEnd,
          firstUncertain,
          secondUncertain,
          isOvernightRange,
        );
        setComparison({
          phase: 'error',
          message: `Không thể so sánh: mốc ${uncertainTimes} đang sát ranh giới đổi canh (±15 phút) hoặc đổi tiết khí nên dữ liệu giờ chưa đủ chắc chắn.`,
          boundarySuggestion,
        });
        return;
      }
      const firstLabel = engineSideLabel(firstBundle);
      const secondLabel = engineSideLabel(secondBundle);
      if (!firstLabel || !secondLabel) {
        setComparison({ phase: 'error', message: 'Không thể so sánh: thiếu nhãn canh hoặc quy ước Tý muộn từ engine.' });
        return;
      }
      const result = compareCandidateBirthTimes(
        { sampleTime: rangeFrom, bundle: firstBundle },
        { sampleTime: rangeTo, bundle: secondBundle },
      );
      if (result.status !== 'ok') {
        setComparison({ phase: 'error', message: 'Không thể so sánh: dữ liệu trả về chưa đủ để đối chiếu.' });
        return;
      }
      setComparison({ phase: 'ready', result, firstLabel, secondLabel, firstTime: rangeFrom, secondTime: rangeTo });
    } catch {
      if (controller.signal.aborted || runId !== runIdRef.current) return;
      setComparison({ phase: 'error', message: 'Không thể so sánh hai mốc lúc này. Hãy thử lại hoặc đọc theo ngày sinh.' });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };
  const selectChoice = (next: SourceChoice) => {
    setChoice(next);
    setError(false);
  };
  const dateOnly = () => {
    setError(false);
    onChange({ hasBirthTime: false, hourCertaintyMode: 'UNKNOWN',
      hourOrigin: undefined, hospitalVerifiedHour: false, lockedShichenBranch: null });
    onRead();
  };
  const useClock = () => {
    if (!/^\d{1,2}$/.test(hour) || !/^\d{1,2}$/.test(minute) || Number(hour) > 23 || Number(minute) > 59 || (Number(hour) === 23 && !lateZi)) {
      setError(true); return;
    }
    onChange({ hour: Number(hour), minute: Number(minute), hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME', hourOrigin: 'entered', hospitalVerifiedHour: false, lockedShichenBranch: null,
      ...(Number(hour) === 23 && lateZi ? { lateZiPolicy: lateZi } : {}) });
    onRead();
  };
  const choiceBtnCls = (active: boolean) =>
    `vm-btn min-h-[44px]${active ? ' border-[var(--astral-gold-border)] bg-[var(--bg-elevated)] font-semibold' : ''}`;
  return <section data-testid="hour-source-check" className="mx-auto max-w-[760px] space-y-5 px-4 py-6">
    <header className="space-y-1.5 border-b border-[var(--border-fine)] pb-4">
      <p className="m-0 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]">
        KHẢO GIỜ SINH · LỘ TRÌNH 2 BƯỚC XÁC THỰC
      </p>
      <h1 className="vm-plain-heading m-0">Kiểm tra giờ sinh</h1>
      <p className="vm-plain-prose m-0">Bạn có thể kiểm tra nguồn mình biết. Ứng dụng không xác minh giấy tờ và không tự chọn giờ. Nếu chưa biết giờ, bạn vẫn đọc được phần dựa trên ngày sinh.</p>
    </header>

    <ol
      data-testid="khao-gio-stepper"
      aria-label="Lộ trình 2 bước khảo giờ sinh"
      className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2"
    >
      <li
        aria-current="step"
        className="rounded-xl border border-[var(--vermilion-border)] border-l-[3px] border-l-[var(--vermilion-anchor)] bg-[var(--bg-elevated)] p-3.5"
      >
        <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
          <span>Bước 1 · Đang ở đây</span>
        </div>
        <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-deep)]">
          Kiểm tra nguồn giờ &amp; đối chiếu 2 khung giờ nghi vấn
        </p>
      </li>
      <li className="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-3.5">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
            <span>Bước 2 · Tùy chọn</span>
          </div>
          <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
            Khảo nghiệm mốc đời thực bằng mô hình xác suất (Bayesian)
          </p>
        </div>
        {onOpenBayesianRectification && (
          <button
            type="button"
            data-testid="khao-gio-step2-cta"
            className="vm-btn min-h-[44px] self-start border-[var(--astral-gold-border)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)]"
            style={{ minHeight: '44px' }}
            onClick={onOpenBayesianRectification}
          >
            Chuyển sang Bước 2 →
          </button>
        )}
      </li>
    </ol>
    {confirmedDate && (
      <div data-testid="hour-source-lunar-banner" className="vm-callout rounded-lg px-3 py-2 text-sm text-[var(--ink-deep)]">
        <span>Dương lịch: {pad2(profile.day)}/{pad2(profile.month)}/{profile.year}</span>
        {activeLunar && (
          <span>
            {' · '}Âm lịch: {pad2(activeLunar.lunarDay)}/{pad2(activeLunar.lunarMonth)}/{activeLunar.lunarYear} ÂL
            {activeLunar.isLeapMonth ? ' (tháng nhuận)' : ''}
          </span>
        )}
        {solarTermName && <span> · Tiết khí: {solarTermName}</span>}
      </div>
    )}
    <div className="flex flex-col items-start gap-3">
      <button type="button" aria-pressed={choice === 'record'} className={choiceBtnCls(choice === 'record')} onClick={() => selectChoice('record')}>Giờ ghi trong hồ sơ</button>
      <button type="button" aria-pressed={choice === 'family'} className={choiceBtnCls(choice === 'family')} onClick={() => selectChoice('family')}>Người nhà nhớ khoảng giờ</button>
      <button type="button" aria-pressed={false} className="vm-btn min-h-[44px]" onClick={dateOnly}>Chưa biết giờ</button>
    </div>
    {choice === 'record' && <div className="space-y-3">
      <p className="vm-plain-prose">Nhập giờ bạn đọc được từ hồ sơ. Nguồn này do bạn cung cấp, chưa được ứng dụng xác minh.</p>
      <div className="flex flex-wrap gap-4">
        <label htmlFor="hour-source-clock-hour" className="inline-flex items-center gap-2">Giờ <input id="hour-source-clock-hour" aria-label="Giờ" inputMode="numeric" maxLength={2} min={0} max={23} value={hour} onChange={e => { setHour(e.target.value); setError(false); }} className="min-h-[44px] min-w-[44px] w-20 rounded border px-3 py-2" style={{ minHeight: '44px' }} /></label>
        <label htmlFor="hour-source-clock-minute" className="inline-flex items-center gap-2">Phút <input id="hour-source-clock-minute" aria-label="Phút" inputMode="numeric" maxLength={2} min={0} max={59} value={minute} onChange={e => { setMinute(e.target.value); setError(false); }} className="min-h-[44px] min-w-[44px] w-20 rounded border px-3 py-2" style={{ minHeight: '44px' }} /></label>
      </div>
      {Number(hour) === 23 && hour !== '' && <label className="flex flex-wrap items-center gap-2">Quy ước giờ Tý muộn
        <select aria-label="Quy ước giờ Tý muộn" value={lateZi} onChange={e => { setLateZi(e.target.value as typeof lateZi); setError(false); }} className="min-h-[44px] h-[44px] max-w-full rounded border px-3 py-2" style={{ minHeight: '44px', height: '44px' }}>
          <option value="">Chọn quy ước</option><option value="current-day">Giữ ngày sinh</option><option value="next-day">Tính sang ngày tiếp theo</option>
        </select></label>}
      {showRecordLateZiWarning && (
        <p data-testid="late-zi-next-day-warning" className="vm-callout text-sm">
          Lưu ý giờ Tý muộn: khung 23:xx (hoặc 22:xx khi dùng giờ Mặt Trời thật) nằm sát ranh nửa đêm; nếu chọn quy ước tính sang ngày tiếp theo thì Can Chi ngày và ngày Âm lịch có thể dịch sang ngày hôm sau.
        </p>
      )}
      {error && <p role="alert" className="vm-callout text-sm" style={{ color: 'var(--vermilion-ink)' }}>Hãy nhập giờ từ 0 đến 23, phút từ 0 đến 59 và chọn quy ước nếu giờ là 23.</p>}
      <p className="vm-plain-prose">Đang dùng cách tính {profile.timeMode === 'true-solar' ? 'giờ Mặt Trời thật' : 'giờ đồng hồ'}. Quy ước Tý muộn nêu trên áp dụng cho giờ đồng hồ; giờ Mặt Trời thật có thể khác khung.</p>
      <button type="button" className="vm-btn vm-btn-primary min-h-[44px]" onClick={useClock}>Dùng giờ đã nhập</button>
    </div>}
    {choice === 'family' && <div className="space-y-3">
      <p className="vm-plain-prose">Ứng dụng không tự chọn một giờ đại diện cho khoảng nhớ. Nhập khoảng giờ trong cùng một ngày (hoặc khoảng qua đêm từ 18:00 đến 06:00) để xem các khung canh trùng nhau (theo giờ đồng hồ).</p>
      {profile.timeMode === 'true-solar' && <p className="vm-plain-prose vm-callout text-sm">Chỉ là hướng dẫn đối chiếu theo giờ đồng hồ, không phải kết quả tính giờ Mặt Trời thật.</p>}
      <div className="flex flex-wrap gap-4">
        <label className="inline-flex items-center gap-2">Từ giờ <input aria-label="Từ giờ" type="time" value={rangeFrom} onChange={e => setRangeFrom(e.target.value)} className="min-h-[44px] min-w-[44px] h-[44px] max-w-full rounded border px-3 py-2" style={{ minHeight: '44px', height: '44px' }} /></label>
        <label className="inline-flex items-center gap-2">Đến giờ <input aria-label="Đến giờ" type="time" value={rangeTo} onChange={e => setRangeTo(e.target.value)} className="min-h-[44px] min-w-[44px] h-[44px] max-w-full rounded border px-3 py-2" style={{ minHeight: '44px', height: '44px' }} /></label>
      </div>
      {rangeInvalid && <p role="alert" className="vm-plain-prose">Khoảng giờ không hợp lệ: hai mốc phải trong cùng ngày (trừ khoảng qua đêm từ 18:00 đến 06:00) và mốc đầu trước mốc sau.</p>}
      {rangeEqual && <p role="alert" className="vm-plain-prose">Hai mốc phải khác nhau để so sánh.</p>}
      {isOvernightRange && (
        <p data-testid="overnight-range-notice" className="vm-callout text-sm">
          Khoảng giờ vắt qua nửa đêm ({rangeFrom} hôm trước đến {rangeTo} hôm sau). Các khung sau 00:00 thuộc phần qua nửa đêm và ngày sinh thực tế có thể khác quy ước trước nửa đêm.
        </p>
      )}
      {showFamilyLateZiWarning && (
        <p data-testid="late-zi-next-day-warning" className="vm-callout text-sm">
          Lưu ý giờ Tý muộn: khoảng giờ có mốc 23:xx (hoặc 22:xx khi dùng giờ Mặt Trời thật) hoặc vắt qua nửa đêm; nếu áp dụng quy ước tính sang ngày tiếp theo thì Can Chi ngày và ngày Âm lịch có thể dịch sang ngày hôm sau.
        </p>
      )}
      {rangeOverlaps.length > 0 && <div data-testid="family-range-result">
        <ul className="space-y-1">
          {rangeOverlaps.map((s) => <li key={`${s.name}-${s.start}-${s.postMidnight ? 'next' : 'same'}`}>
            {s.name} {fmt(s.overlapStart)}–{fmt(s.overlapEnd)}
            {s.postMidnight && <span> (qua nửa đêm)</span>}
            {s.late && <span> (Tý muộn: quy ước ngày sinh có thể khác)</span>}
          </li>)}
        </ul>
      </div>}
      {canCompare && <button type="button" className="vm-btn vm-btn-primary min-h-[44px]" onClick={compareSamples} disabled={comparison.phase === 'loading'}>So sánh hai mốc</button>}
      {comparison.phase === 'loading' && <p role="status" className="vm-plain-prose">Đang so sánh hai mẫu ở hai đầu khoảng...</p>}
      {comparison.phase === 'error' && <div data-testid="candidate-comparison-error" className="space-y-3">
        <p role="alert" className="vm-plain-prose">{comparison.message}</p>
        <div className="flex flex-wrap gap-2">
          {comparison.boundarySuggestion && (
            <button
              type="button"
              data-testid="boundary-shift-20m-btn"
              className="vm-btn vm-btn-primary min-h-[44px]"
              onClick={() => {
                setRangeFrom(comparison.boundarySuggestion!.targetFrom);
                setRangeTo(comparison.boundarySuggestion!.targetTo);
              }}
            >
              Dịch ±20 phút vào giữa canh ({comparison.boundarySuggestion.targetFrom}–{comparison.boundarySuggestion.targetTo})
            </button>
          )}
          <button type="button" className="vm-btn min-h-[44px]" onClick={compareSamples}>Thử lại</button>
        </div>
      </div>}
      {comparison.phase === 'ready' && <div data-testid="candidate-comparison-result" className="space-y-3">
        <p className="vm-plain-prose">
          Chỉ so sánh hai mẫu tại hai đầu khoảng ({comparison.firstTime} và {comparison.secondTime}), không đại diện cho toàn bộ khoảng và không chứng minh giờ sinh thật. Không kết luận mốc nào đúng.
        </p>
        <p className="vm-plain-prose">
          Trạng thái Giống nhau / Khác nhau / Thiếu dữ liệu chỉ xét chứng cứ nguồn đã duyệt, không phải kết luận toàn bộ cung giống hay khác.
        </p>
        <ul className="space-y-2">
          {comparison.result.rows.map((row) => {
            const testId = ROW_TEST_IDS[row.palace];
            const renderSide = (sideKey: 'A' | 'B', time: string, label: string, side: CandidatePalaceSide) => {
              const heading = `${sideKey} (${time}, ${label}, cung ${side.cungChi})`;
              const thanNote = side.thanPalaceName ? ` (Thân cư ${side.thanPalaceName})` : '';
              const majorStarsLine = `Chính tinh: ${side.majorStars.length > 0 ? side.majorStars.join(', ') : 'Vô Chính Diệu'}`;
              if (side.evidence.length === 0) {
                return <div className="mt-1">
                  <div>{heading} không có quy tắc nguồn khớp.{thanNote}</div>
                  <div className="text-sm text-[var(--ink-secondary)]">{majorStarsLine}</div>
                </div>;
              }
              return <div className="mt-1">
                <div>{heading}{thanNote}:</div>
                <div className="text-sm text-[var(--ink-secondary)]">{majorStarsLine}</div>
                <ul className="mt-1 space-y-1 pl-4 text-sm">
                  {side.evidence.map((e, idx) => (
                    <li key={`${e.term}-${e.section}-${e.condition}-${idx}`}>
                      <strong>{e.condition}</strong>: {e.meaning}{' '}
                      <span className="text-[var(--ink-secondary)]">({formatSourceWithSection(e.source, e.section)})</span>
                    </li>
                  ))}
                </ul>
              </div>;
            };
            return <li key={row.palace} data-testid={testId}>
              <strong>{row.palace}</strong> — {evidenceStatusVi(row.evidenceStatus)}
              {renderSide('A', comparison.firstTime, comparison.firstLabel, row.first)}
              {renderSide('B', comparison.secondTime, comparison.secondLabel, row.second)}
            </li>;
          })}
          <li data-testid="candidate-row-bazi">
            <strong>Bát Tự</strong> — Ngày: A {comparison.result.bazi.dayPillar.first} / B {comparison.result.bazi.dayPillar.second}; Giờ: A {comparison.result.bazi.hourPillar.first} / B {comparison.result.bazi.hourPillar.second}
            {comparison.result.bazi.dayPillar.warning && <p>{comparison.result.bazi.dayPillar.warning}</p>}
          </li>
        </ul>
      </div>}
      <button type="button" className="vm-btn vm-btn-primary min-h-[44px]" onClick={dateOnly}>Đọc theo ngày sinh</button>
    </div>}
    <div className="flex flex-wrap items-center gap-3">
      {onOpenBayesianRectification && (
        <button
          type="button"
          data-testid="open-bayesian-rectification-btn"
          className="vm-btn min-h-[44px]"
          onClick={onOpenBayesianRectification}
        >
          Đối chiếu mốc đời thực (5–6 câu hỏi)
        </button>
      )}
      <button type="button" className="vm-plain-link min-h-[44px]" onClick={onRead}>Quay lại bài đọc</button>
    </div>
  </section>;
}
