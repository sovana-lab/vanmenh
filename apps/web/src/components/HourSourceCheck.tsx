import { useEffect, useRef, useState } from 'react';
import { fetchChartBundle, toBirthInputPayload } from '../lib/apiClient';
import { isValidCivilDate } from '../lib/constants';
import type { BirthProfileState } from '../lib/urlState';
import type { WebFullBundle } from '../types/viewModels';
import { compareCandidateBirthTimes, type CandidateTimeComparisonResult } from './plain-reading/candidateBirthTimeComparison';

type SourceChoice = 'record' | 'family' | null;
type ComparisonState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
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
export function HourSourceCheck({ profile, onChange, onRead }: {
  profile: BirthProfileState;
  onChange: (patch: Partial<BirthProfileState>) => void;
  onRead: () => void;
}) {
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
  const rangeInvalid = bothEndpoints && (rangeStart === null || rangeEnd === null || rangeStart > rangeEnd);
  const rangeEqual = bothEndpoints && rangeStart !== null && rangeEnd !== null && rangeStart === rangeEnd;
  const confirmedDate = profile.hasBirthDate === true && isValidCivilDate(profile.year, profile.month, profile.day);
  const canCompare = confirmedDate && rangeStart !== null && rangeEnd !== null && rangeStart < rangeEnd;
  const rangeOverlaps = !rangeInvalid && rangeStart !== null && rangeEnd !== null && rangeStart <= rangeEnd
    ? SEGMENTS.map((s) => ({ ...s, overlapStart: Math.max(rangeStart, s.start), overlapEnd: Math.min(rangeEnd, s.end) }))
        .filter((s) => s.overlapStart <= s.overlapEnd)
    : [];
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
      const firstBundle = await fetchAt(rangeFrom);
      if (controller.signal.aborted || runId !== runIdRef.current) return;
      const secondBundle = await fetchAt(rangeTo);
      if (controller.signal.aborted || runId !== runIdRef.current) return;
      if (hasEngineUncertainty(firstBundle) || hasEngineUncertainty(secondBundle)) {
        setComparison({ phase: 'error', message: 'Không thể so sánh: dữ liệu giờ ở mốc chưa đủ chắc chắn.' });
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
  const dateOnly = () => {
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
  return <section data-testid="hour-source-check" className="mx-auto max-w-[760px] space-y-5 px-4 py-6">
    <h1 className="vm-plain-heading">Kiểm tra giờ sinh</h1>
    <p className="vm-plain-prose">Bạn có thể kiểm tra nguồn mình biết. Ứng dụng không xác minh giấy tờ và không tự chọn giờ. Nếu chưa biết giờ, bạn vẫn đọc được phần dựa trên ngày sinh.</p>
    <div className="flex flex-col items-start gap-3">
      <button type="button" className="vm-btn min-h-[44px]" onClick={() => setChoice('record')}>Giờ ghi trong hồ sơ</button>
      <button type="button" className="vm-btn min-h-[44px]" onClick={() => setChoice('family')}>Người nhà nhớ khoảng giờ</button>
      <button type="button" className="vm-btn min-h-[44px]" onClick={dateOnly}>Chưa biết giờ</button>
    </div>
    {choice === 'record' && <div className="space-y-3">
      <p className="vm-plain-prose">Nhập giờ bạn đọc được từ hồ sơ. Nguồn này do bạn cung cấp, chưa được ứng dụng xác minh.</p>
      <div className="flex flex-wrap gap-4">
        <label className="inline-flex items-center gap-2">Giờ <input aria-label="Giờ" inputMode="numeric" value={hour} onChange={e=>setHour(e.target.value)} className="min-h-[44px] min-w-[44px] w-20 rounded border px-3 py-2" style={{ minHeight: '44px' }} /></label>
        <label className="inline-flex items-center gap-2">Phút <input aria-label="Phút" inputMode="numeric" value={minute} onChange={e=>setMinute(e.target.value)} className="min-h-[44px] min-w-[44px] w-20 rounded border px-3 py-2" style={{ minHeight: '44px' }} /></label>
      </div>
      {Number(hour) === 23 && hour !== '' && <label className="flex flex-wrap items-center gap-2">Quy ước giờ Tý muộn
        <select aria-label="Quy ước giờ Tý muộn" value={lateZi} onChange={e=>setLateZi(e.target.value as typeof lateZi)} className="min-h-[44px] h-[44px] max-w-full rounded border px-3 py-2" style={{ minHeight: '44px', height: '44px' }}>
          <option value="">Chọn quy ước</option><option value="current-day">Giữ ngày sinh</option><option value="next-day">Tính sang ngày tiếp theo</option>
        </select></label>}
      {error && <p role="alert" className="vm-callout text-sm" style={{ color: 'var(--vermilion-ink)' }}>Hãy nhập giờ từ 0 đến 23, phút từ 0 đến 59 và chọn quy ước nếu giờ là 23.</p>}
      <p className="vm-plain-prose">Đang dùng cách tính {profile.timeMode === 'true-solar' ? 'giờ Mặt Trời thật' : 'giờ đồng hồ'}. Quy ước Tý muộn nêu trên áp dụng cho giờ đồng hồ; giờ Mặt Trời thật có thể khác khung.</p>
      <button type="button" className="vm-btn vm-btn-primary min-h-[44px]" onClick={useClock}>Dùng giờ đã nhập</button>
    </div>}
    {choice === 'family' && <div className="space-y-3">
      <p className="vm-plain-prose">Ứng dụng không tự chọn một giờ đại diện cho khoảng nhớ. Nhập khoảng giờ trong cùng một ngày để xem các khung canh trùng nhau (theo giờ đồng hồ).</p>
      {profile.timeMode === 'true-solar' && <p className="vm-plain-prose vm-callout text-sm">Chỉ là hướng dẫn đối chiếu theo giờ đồng hồ, không phải kết quả tính giờ Mặt Trời thật.</p>}
      <div className="flex flex-wrap gap-4">
        <label className="inline-flex items-center gap-2">Từ giờ <input aria-label="Từ giờ" type="time" value={rangeFrom} onChange={e => setRangeFrom(e.target.value)} className="min-h-[44px] min-w-[44px] h-[44px] max-w-full rounded border px-3 py-2" style={{ minHeight: '44px', height: '44px' }} /></label>
        <label className="inline-flex items-center gap-2">Đến giờ <input aria-label="Đến giờ" type="time" value={rangeTo} onChange={e => setRangeTo(e.target.value)} className="min-h-[44px] min-w-[44px] h-[44px] max-w-full rounded border px-3 py-2" style={{ minHeight: '44px', height: '44px' }} /></label>
      </div>
      {rangeInvalid && <p role="alert" className="vm-plain-prose">Khoảng giờ không hợp lệ: hai mốc phải trong cùng ngày và mốc đầu trước mốc sau.</p>}
      {rangeEqual && <p role="alert" className="vm-plain-prose">Hai mốc phải khác nhau để so sánh.</p>}
      {rangeOverlaps.length > 0 && <div data-testid="family-range-result">
        <ul className="space-y-1">
          {rangeOverlaps.map((s) => <li key={`${s.name}-${s.start}`}>
            {s.name} {fmt(s.overlapStart)}–{fmt(s.overlapEnd)}
            {s.late && <span> (Tý muộn: quy ước ngày sinh có thể khác)</span>}
          </li>)}
        </ul>
      </div>}
      {canCompare && <button type="button" className="vm-btn vm-btn-primary min-h-[44px]" onClick={compareSamples} disabled={comparison.phase === 'loading'}>So sánh hai mốc</button>}
      {comparison.phase === 'loading' && <p role="status" className="vm-plain-prose">Đang so sánh hai mẫu ở hai đầu khoảng...</p>}
      {comparison.phase === 'error' && <div data-testid="candidate-comparison-error" className="space-y-3">
        <p role="alert" className="vm-plain-prose">{comparison.message}</p>
        <button type="button" className="vm-btn min-h-[44px]" onClick={compareSamples}>Thử lại</button>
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
            const testId = row.palace === 'Quan Lộc' ? 'candidate-row-quan-loc' : 'candidate-row-phu-the';
            const renderSide = (sideKey: 'A' | 'B', time: string, label: string, side: typeof row.first) => {
              const heading = `${sideKey} (${time}, ${label}, cung ${side.cungChi})`;
              if (side.evidence.length === 0) return <div>{heading} không có quy tắc nguồn khớp.</div>;
              return <div>
                {heading}:
                <ul className="mt-1 space-y-1 pl-4 text-sm">
                  {side.evidence.map((e) => <li key={`${e.term}-${e.section}-${e.condition}`}>
                    <span>{e.section} — {e.condition} — {e.meaning} ({e.source})</span>
                  </li>)}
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
    <button type="button" className="vm-plain-link min-h-[44px]" onClick={onRead}>Quay lại bài đọc</button>
  </section>;
}
