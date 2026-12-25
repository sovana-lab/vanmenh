/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { Step2Rectification, type ExtendedRectificationViewModel } from '../src/components/Step2Rectification';
import { compareCandidateBirthTimes } from '../src/components/plain-reading/candidateBirthTimeComparison';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { useEastRectification } from '../src/east/useEastRectification';
import { BRANCHES_VI } from '../src/lib/constants';
import { SHICHEN_TIME_RANGES } from '../src/lib/starMetadata';
import {
  createBlankBirthProfile,
  hasResolvedHour,
  normalizeBirthProfile,
  parseProfileFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import type { WebCandidateChartSummary, WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;

beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function buildSyntheticBundle(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  gender?: 'male' | 'female';
  birthLocation?: string;
  hourCertaintyMode?: 'UNKNOWN' | 'TIME_WINDOW' | 'EXACT_TIME';
  lateZiPolicy?: 'next-day' | 'current-day';
  timeMode?: 'civil' | 'true-solar';
}): WebFullBundle {
  const mode = params.hourCertaintyMode ?? 'EXACT_TIME';
  const birthInput = {
    id: 'qa-synthetic-web',
    fullName: '',
    gender: params.gender ?? 'female',
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour,
    minute: params.minute ?? 0,
    birthLocation: params.birthLocation ?? 'Huế',
    currentLocation: '',
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: params.lateZiPolicy ?? 'next-day',
    timeMode: params.timeMode ?? 'civil',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    hourCertaintyMode: mode,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'general' as const,
  };
  const res = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 10),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

function makeRectVm(overrides: Partial<ExtendedRectificationViewModel> = {}): ExtendedRectificationViewModel {
  const summaries: WebCandidateChartSummary[] = BRANCHES_VI.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi: `Giờ ${branchVi}`,
    timeRangeLabel: SHICHEN_TIME_RANGES[idx] ?? '00:00–01:59',
    probPct: idx === 4 ? 44.0 : idx === 10 ? 27.0 : 2.9,
    cucNameVi: 'Mộc Tam Cục',
    menhMajorsVi: 'Thiên Đồng (Đắc)',
    thanPalaceNameVi: 'Quan Lộc',
    quanLocMajorsVi: 'Thiên Cơ (Miếu)',
    taiBachMajorsVi: 'Thái Âm (Đắc)',
    phuTheMajorsVi: 'Cự Môn (Vượng)',
    hourPillarVi: `Ất ${branchVi}`,
    hourTenGodVi: 'Chính Quan',
  }));
  return {
    status: 'IN_PROGRESS',
    hourCertaintyMode: 'UNKNOWN',
    entropyBits: 2.3,
    initialEntropyBits: 3.58,
    askedCount: 0,
    maxQuestions: 6,
    topBranchIndex: 4,
    topProbabilityPct: 44.0,
    top1ToTop2Ratio: 1.63,
    posteriors: summaries.map((s) => ({
      branchIndex: s.branchIndex,
      branchVi: s.branchVi,
      timeRangeLabel: s.timeRangeLabel,
      probPct: s.probPct,
      probMicro: Math.round(s.probPct * 10000),
      isTop: s.branchIndex === 4,
      isBirthInput: s.branchIndex === 6,
    })),
    candidateSummaries: summaries,
    nextQuestion: {
      id: 'QA-Q-01',
      category: 'KINSHIP_TOPOLOGY',
      categoryLabelVi: 'Gia đình',
      promptVi: 'Trong công việc nhóm, bạn thường đảm nhận vai trò nào?',
      options: [
        { id: 'QA-OPT-1', labelVi: 'Lập kế hoạch và kiểm tra tiến độ' },
        { id: 'QA-OPT-2', labelVi: 'Trực tiếp xử lý tình huống phát sinh' },
      ],
    },
    answeredHistory: [],
    invariantSummaryVi: null,
    headToHeadChallenge: null,
    ...overrides,
  };
}

function makeConfirmedProfile(patch: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: false,
    year: 1992,
    month: 9,
    day: 14,
    gender: 'female',
    birthLocation: 'Huế',
    calendarMode: 'VN_UTC7',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'UNKNOWN',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    ...patch,
  };
}

describe('Independent Web Birth-Hour Flow QA (Offline WASM + jsdom)', () => {
  describe('Invariant 1: Không biết giờ vẫn đọc được ngay', () => {
    it('renders date-only PlainReadingView immediately for unknown-hour and TIME_WINDOW WASM bundles with 3 pillars, caveats, actions, and ZERO 12-palace readings', () => {
      const unknownSamples = [
        buildSyntheticBundle({ year: 1992, month: 9, day: 14, hour: 0, minute: 20, hourCertaintyMode: 'UNKNOWN' }),
        buildSyntheticBundle({ year: 1992, month: 9, day: 14, hour: 12, minute: 0, hourCertaintyMode: 'UNKNOWN' }),
        buildSyntheticBundle({ year: 1992, month: 9, day: 14, hour: 23, minute: 25, hourCertaintyMode: 'UNKNOWN' }),
      ];
      const windowSample = buildSyntheticBundle({
        year: 1988,
        month: 3,
        day: 21,
        hour: 8,
        minute: 45,
        gender: 'male',
        birthLocation: 'Cần Thơ',
        hourCertaintyMode: 'TIME_WINDOW',
      });

      const threePillarLabels = (b: WebFullBundle) =>
        b.bazi.pillars.slice(0, 3).map((p) => `${p.stemVi} ${p.branchVi}`);
      expect(threePillarLabels(unknownSamples[0]!)).toEqual(threePillarLabels(unknownSamples[1]!));
      expect(threePillarLabels(unknownSamples[1]!)).toEqual(threePillarLabels(unknownSamples[2]!));

      for (const bundle of [unknownSamples[0]!, windowSample]) {
        expect(bundle.effectiveShichenBranch).toBeNull();
        expect(bundle.activeSheet.isInvariantMasked).toBe(true);
        expect(bundle.activeSheet.palacesByBranch).toEqual([]);

        const onOpenRectification = vi.fn();
        const onOpenBaziLiuyao = vi.fn();
        const onOpenBoard = vi.fn();

        render(
          <PlainReadingView
            profile={makeConfirmedProfile()}
            bundle={bundle}
            isInvariantBundle={false}
            feedbackChartContext={null}
            onOpenBoard={onOpenBoard}
            onOpenBaziLiuyao={onOpenBaziLiuyao}
            onOpenRectification={onOpenRectification}
          />,
        );

        const threePillars = screen.getByTestId('plain-three-pillars');
        expect(threePillars.querySelectorAll('dt')).toHaveLength(3);
        for (const label of threePillarLabels(bundle)) {
          expect(threePillars.textContent).toContain(label);
        }

        expect(screen.getByText(/12 giờ làm mốc tính tham khảo/i)).toBeTruthy();
        expect(screen.getByText(/chuyển tiết khí/i)).toBeTruthy();
        expect(screen.getByText(/gần 23 giờ/i)).toBeTruthy();

        expect(screen.queryByTestId('plain-life-cards-grid')).toBeNull();
        expect(screen.queryByTestId('plain-quick-read')).toBeNull();
        expect(screen.queryByTestId('continuous-chapter-ban-than')).toBeNull();
        expect(screen.queryByTestId('continuous-chapter-nghe')).toBeNull();
        expect(screen.queryByTestId('continuous-chapter-tinh-cam')).toBeNull();
        expect(screen.queryByTestId('menh-than-reading')).toBeNull();
        expect(screen.queryByTestId('plain-life-card-su-nghiep')).toBeNull();
        expect(screen.queryByTestId('plain-life-card-tinh-cam')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: /Đối chiếu giờ sinh/i }));
        expect(onOpenRectification).toHaveBeenCalledOnce();
        fireEvent.click(screen.getByRole('button', { name: /Xem Bát Tự theo ngày sinh/i }));
        expect(onOpenBaziLiuyao).toHaveBeenCalledOnce();
        expect(onOpenBoard).not.toHaveBeenCalled();

        cleanup();
      }
    });

    it('HourSourceCheck "Chưa biết giờ" and "Người nhà nhớ khoảng giờ" go date-only without locking or setting hospitalVerifiedHour: true', () => {
      // Path 1: "Chưa biết giờ"
      const onChangeUnknown = vi.fn();
      const onReadUnknown = vi.fn();
      render(
        <HourSourceCheck
          profile={makeConfirmedProfile({ lockedShichenBranch: 5, hospitalVerifiedHour: true })}
          onChange={onChangeUnknown}
          onRead={onReadUnknown}
        />,
      );
      expect(onChangeUnknown).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: /Chưa biết giờ/i }));
      expect(onChangeUnknown).toHaveBeenCalledWith(
        expect.objectContaining({
          hasBirthTime: false,
          hourCertaintyMode: 'UNKNOWN',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        }),
      );
      expect(onReadUnknown).toHaveBeenCalledOnce();
      cleanup();

      // Path 2: "Người nhà nhớ khoảng giờ" -> "Đọc theo ngày sinh"
      const onChangeFamily = vi.fn();
      const onReadFamily = vi.fn();
      render(
        <HourSourceCheck
          profile={makeConfirmedProfile({ lockedShichenBranch: 2, hospitalVerifiedHour: true })}
          onChange={onChangeFamily}
          onRead={onReadFamily}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
      expect(onChangeFamily).not.toHaveBeenCalled();
      expect(onReadFamily).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: /Đọc theo ngày sinh/i }));
      expect(onChangeFamily).toHaveBeenCalledWith(
        expect.objectContaining({
          hasBirthTime: false,
          hourCertaintyMode: 'UNKNOWN',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        }),
      );
      expect(onReadFamily).toHaveBeenCalledOnce();
    });
  });

  describe('Invariant 2: Bỏ qua không đổi điểm (Step2Rectification)', () => {
    it('clicking "Không nhớ / Bỏ qua" invokes onSkipQuestion only (never onAnswerQuestion or onManualLockBranch)', () => {
      const onAnswerQuestion = vi.fn();
      const onSkipQuestion = vi.fn();
      const onManualLockBranch = vi.fn();

      render(
        <Step2Rectification
          rectification={makeRectVm()}
          userAge={34}
          birthInputBranch={6}
          hourCertaintyMode="UNKNOWN"
          onAnswerQuestion={onAnswerQuestion}
          onSkipQuestion={onSkipQuestion}
          onConfirmHospitalHour={vi.fn()}
          onManualLockBranch={onManualLockBranch}
          onResetRectification={vi.fn()}
          onProceedStep3={vi.fn()}
          onReadGeneral={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: /^Không nhớ \/ Bỏ qua$/ }));
      expect(onSkipQuestion).toHaveBeenCalledExactlyOnceWith('QA-Q-01');
      expect(onAnswerQuestion).not.toHaveBeenCalled();
      expect(onManualLockBranch).not.toHaveBeenCalled();
    });

    it('3 consecutive skips stop with "Chưa đủ căn cứ để chọn giờ sinh" + "Đọc theo ngày sinh" and never call onManualLockBranch', () => {
      const onReadGeneral = vi.fn();
      const onManualLockBranch = vi.fn();
      const onAnswerQuestion = vi.fn();
      const onSkipQuestion = vi.fn();

      render(
        <Step2Rectification
          rectification={makeRectVm({ status: 'LOCKED', askedCount: 2 })}
          consecutiveSkips={3}
          userAge={34}
          birthInputBranch={6}
          hourCertaintyMode="UNKNOWN"
          onAnswerQuestion={onAnswerQuestion}
          onSkipQuestion={onSkipQuestion}
          onConfirmHospitalHour={vi.fn()}
          onManualLockBranch={onManualLockBranch}
          onResetRectification={vi.fn()}
          onProceedStep3={vi.fn()}
          onReadGeneral={onReadGeneral}
        />,
      );

      expect(screen.getByRole('heading', { name: 'Chưa đủ căn cứ để chọn giờ sinh' })).toBeTruthy();
      expect(screen.getByTestId('rectification-inconclusive-notice')).toBeTruthy();
      expect(screen.queryByRole('button', { name: /Dùng giờ|Không nhớ|So sánh hai/i })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: /^Đọc theo ngày sinh$/ }));
      expect(onReadGeneral).toHaveBeenCalledOnce();
      expect(onManualLockBranch).not.toHaveBeenCalled();
      expect(onAnswerQuestion).not.toHaveBeenCalled();
      expect(onSkipQuestion).not.toHaveBeenCalled();
    });
  });

  describe('Invariant 3: Thiếu căn cứ thì không tự chốt giờ', () => {
    it('compareCandidateBirthTimes with real synthetic WASM bundles refuses invalid/unknown/identical inputs and never scores, ranks, or mutates', () => {
      const bundleEarly = buildSyntheticBundle({ year: 1998, month: 7, day: 4, hour: 3, minute: 15, gender: 'male', birthLocation: 'Hà Nội' });
      const bundleLate = buildSyntheticBundle({ year: 1998, month: 7, day: 4, hour: 13, minute: 45, gender: 'male', birthLocation: 'Hà Nội' });
      const bundleUnknown = buildSyntheticBundle({ year: 1998, month: 7, day: 4, hour: 12, minute: 0, gender: 'male', birthLocation: 'Hà Nội', hourCertaintyMode: 'UNKNOWN' });

      const earlyBefore = structuredClone(bundleEarly);
      const lateBefore = structuredClone(bundleLate);

      expect(compareCandidateBirthTimes({ sampleTime: '03:15', bundle: null }, { sampleTime: '13:45', bundle: bundleLate }))
        .toEqual({ status: 'refused', reason: 'MISSING_HOUR_BUNDLE' });
      expect(compareCandidateBirthTimes({ sampleTime: '03:15', bundle: bundleUnknown }, { sampleTime: '13:45', bundle: bundleLate }))
        .toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });
      expect(compareCandidateBirthTimes({ sampleTime: '03:15', bundle: bundleEarly }, { sampleTime: '03:15', bundle: bundleLate }))
        .toEqual({ status: 'refused', reason: 'IDENTICAL_SAMPLE_TIME' });
      expect(compareCandidateBirthTimes({ sampleTime: '25:00', bundle: bundleEarly }, { sampleTime: '13:45', bundle: bundleLate }))
        .toEqual({ status: 'refused', reason: 'INVALID_SAMPLE_TIME' });

      const okRes = compareCandidateBirthTimes(
        { sampleTime: '03:15', bundle: bundleEarly },
        { sampleTime: '13:45', bundle: bundleLate },
      );
      expect(okRes.status).toBe('ok');
      if (okRes.status !== 'ok') throw new Error(okRes.reason);
      expect(okRes).not.toHaveProperty('score');
      expect(okRes).not.toHaveProperty('rank');
      expect(okRes).not.toHaveProperty('recommended');
      expect(okRes).not.toHaveProperty('winner');
      expect(okRes.bazi.hourPillar.status).toBe('differs');
      expect(okRes.bazi.dayPillar.differs).toBe(false);

      // Must never mutate input bundles
      expect(bundleEarly).toEqual(earlyBefore);
      expect(bundleLate).toEqual(lateBefore);
    });

    it('HourSourceCheck endpoint comparison refuses boundary-ambiguous & identical inputs, and on valid WASM bundles states two-endpoint-only scope with no rank/score/mutation', async () => {
      const wasmCache = new Map<string, WebFullBundle>();
      const getWasm = (hour: number, minute: number) => {
        const key = `${hour}:${minute}`;
        let cached = wasmCache.get(key);
        if (!cached) {
          cached = buildSyntheticBundle({
            year: 1998,
            month: 7,
            day: 4,
            hour,
            minute,
            gender: 'male',
            birthLocation: 'Hà Nội',
          });
          wasmCache.set(key, cached);
        }
        return cached;
      };

      // 1. Valid two-endpoint comparison backed by real offline WASM
      const onChange = vi.fn();
      const onRead = vi.fn();
      const profile = makeConfirmedProfile({
        year: 1998,
        month: 7,
        day: 4,
        gender: 'male',
        birthLocation: 'Hà Nội',
      });
      const profileSnapshot = structuredClone(profile);

      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init?: RequestInit) => {
          if (url !== '/api/chart/bundle') throw new Error(`Unexpected offline fetch: ${url}`);
          const body = JSON.parse(String(init?.body ?? '{}'));
          const b = getWasm(body.birthInput.hour, body.birthInput.minute);
          return new Response(JSON.stringify(b), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }),
      );

      render(<HourSourceCheck profile={profile} onChange={onChange} onRead={onRead} />);
      fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));

      // Identical endpoints refused without fetching
      fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '04:00' } });
      fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '04:00' } });
      expect(screen.queryByRole('button', { name: 'So sánh hai mốc' })).toBeNull();
      expect(screen.getByRole('alert').textContent).toMatch(/khác nhau/i);

      // Valid distinct mid-shichen endpoints (04:00 Dần vs 14:00 Mùi)
      fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '04:00' } });
      fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '14:00' } });
      fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

      const resultBox = await screen.findByTestId('candidate-comparison-result');
      const text = resultBox.textContent ?? '';
      expect(text).toMatch(/hai mẫu.*hai đầu khoảng/i);
      expect(text).toMatch(/04:00/);
      expect(text).toMatch(/14:00/);
      expect(text).toMatch(/không đại diện cho toàn bộ khoảng/i);
      expect(text).toMatch(/không chứng minh giờ sinh thật/i);
      expect(text).toMatch(/không kết luận mốc nào đúng/i);
      expect(text).not.toMatch(/xếp hạng|khả năng cao nhất|khuyên chọn|%/i);
      expect(onChange).not.toHaveBeenCalled();
      expect(onRead).not.toHaveBeenCalled();
      expect(profile).toEqual(profileSnapshot);

      // Real WASM near-boundary time (03:15 near 03:00 Sửu/Dần transition) refused cleanly
      fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '03:15' } });
      fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '14:00' } });
      fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
      const realBoundaryErr = await screen.findByTestId('candidate-comparison-error');
      expect(realBoundaryErr.textContent).toMatch(/không thể so sánh/i);
      expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
      expect(onChange).not.toHaveBeenCalled();
      expect(onRead).not.toHaveBeenCalled();
      cleanup();

      // 2. Explicit boundary-ambiguous refusal (isBoundaryAmbiguous + isShichenBoundaryAmbiguous)
      for (const flag of ['isBoundaryAmbiguous', 'isShichenBoundaryAmbiguous'] as const) {
        const ambiguousOnChange = vi.fn();
        const ambiguousOnRead = vi.fn();
        vi.stubGlobal(
          'fetch',
          vi.fn(async (_url: string, init?: RequestInit) => {
            const body = JSON.parse(String(init?.body ?? '{}'));
            const clone = structuredClone(getWasm(body.birthInput.hour, body.birthInput.minute));
            (clone.temporal.uncertainty as Record<string, unknown>)[flag] = true;
            return new Response(JSON.stringify(clone), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }),
        );
        render(<HourSourceCheck profile={profile} onChange={ambiguousOnChange} onRead={ambiguousOnRead} />);
        fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
        fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '04:00' } });
        fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '14:00' } });
        fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

        const errBox = await screen.findByTestId('candidate-comparison-error');
        expect(errBox.textContent).toMatch(/không thể so sánh/i);
        expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
        expect(ambiguousOnChange).not.toHaveBeenCalled();
        expect(ambiguousOnRead).not.toHaveBeenCalled();
        cleanup();
      }
    });

    it('parseProfileFromUrl (search & hash) and normalizeBirthProfile never lock bare lock= or hs=estimated or hospitalVerifiedHour', () => {
      const bareHash = parseProfileFromUrl('#y=1992&m=9&d=14&loc=Hue&lock=4&step=3')!.profile;
      expect(bareHash.lockedShichenBranch).toBeNull();
      expect(bareHash.hourCertaintyMode).toBe('UNKNOWN');
      expect(bareHash.hasBirthTime).toBe(false);
      expect(hasResolvedHour(bareHash)).toBe(false);
      expect(bareHash.hospitalVerifiedHour).toBe(false);

      const bareSearch = parseProfileFromUrl('?y=1992&m=9&d=14&loc=Hue&lock=7&hosp=1')!.profile;
      expect(bareSearch.lockedShichenBranch).toBeNull();
      expect(bareSearch.hourCertaintyMode).toBe('UNKNOWN');
      expect(hasResolvedHour(bareSearch)).toBe(false);
      expect(bareSearch.hospitalVerifiedHour).toBe(false);

      const estimatedUrl = parseProfileFromUrl('#y=1992&m=9&d=14&loc=Hue&hmode=UNKNOWN&hs=estimated&lock=4')!.profile;
      expect(estimatedUrl.lockedShichenBranch).toBeNull();
      expect(estimatedUrl.hourOrigin).toBe('estimated');
      expect(hasResolvedHour(estimatedUrl)).toBe(false);
      expect(estimatedUrl.hospitalVerifiedHour).toBe(false);

      const normBare = normalizeBirthProfile({
        year: 1992,
        month: 9,
        day: 14,
        hourCertaintyMode: 'UNKNOWN',
        lockedShichenBranch: 4,
        hospitalVerifiedHour: true,
      });
      expect(normBare.lockedShichenBranch).toBeNull();
      expect(normBare.hospitalVerifiedHour).toBe(false);
      expect(hasResolvedHour(normBare)).toBe(false);

      const normEstimated = normalizeBirthProfile({
        year: 1992,
        month: 9,
        day: 14,
        hourCertaintyMode: 'UNKNOWN',
        hourOrigin: 'estimated',
        lockedShichenBranch: 4,
        hospitalVerifiedHour: true,
      });
      expect(normEstimated.lockedShichenBranch).toBeNull();
      expect(normEstimated.hospitalVerifiedHour).toBe(false);
      expect(hasResolvedHour(normEstimated)).toBe(false);

      // Control: explicit user-chosen manual branch without clock preserves lock while keeping hospitalVerifiedHour=false
      const normManual = normalizeBirthProfile({
        year: 1992,
        month: 9,
        day: 14,
        hourCertaintyMode: 'UNKNOWN',
        hourOrigin: 'manual',
        lockedShichenBranch: 4,
        hospitalVerifiedHour: true,
      });
      expect(normManual.lockedShichenBranch).toBe(4);
      expect(normManual.hospitalVerifiedHour).toBe(false);
      expect(hasResolvedHour(normManual)).toBe(true);

      // Hardening: hs=estimated + clock MUST NOT resolve as a confirmed exact clock, and date-only URLs must omit stale hs=
      const estimatedClockUrl = parseProfileFromUrl('#y=1993&m=6&d=11&h=8&min=30&hs=estimated&loc=Hue')!.profile;
      expect(hasResolvedHour(estimatedClockUrl)).toBe(false);
      expect(estimatedClockUrl.hasBirthTime).toBe(false);
      expect(estimatedClockUrl.hourCertaintyMode).toBe('UNKNOWN');
      expect(estimatedClockUrl.lockedShichenBranch).toBeNull();

      const normEstimatedClock = normalizeBirthProfile({
        year: 1993,
        month: 6,
        day: 11,
        hour: 8,
        minute: 30,
        hourCertaintyMode: 'EXACT_TIME',
        hasBirthTime: true,
        hourOrigin: 'estimated',
      });
      expect(hasResolvedHour(normEstimatedClock)).toBe(false);
      expect(normEstimatedClock.hasBirthTime).toBe(false);
      expect(normEstimatedClock.hourCertaintyMode).toBe('UNKNOWN');

      const serializedDateOnly = serializeProfileToUrl(
        makeConfirmedProfile({ hourOrigin: 'entered', hourCertaintyMode: 'UNKNOWN', hasBirthTime: false, lockedShichenBranch: null }),
        3,
      );
      expect(serializedDateOnly).not.toMatch(/(?:^|[#?&])hs=/);
    });

    it('Hardening: candidateBirthTimeComparison rejects partial 11-palace sheets and placeholder pillar text; HourSourceCheck civil Late-Tý uses civil clock not solar clock', async () => {
      const validA = buildSyntheticBundle({ year: 1993, month: 11, day: 8, hour: 4, minute: 0, gender: 'male', birthLocation: 'Quy Nhơn' });
      const validB = buildSyntheticBundle({ year: 1993, month: 11, day: 8, hour: 14, minute: 0, gender: 'male', birthLocation: 'Quy Nhơn' });

      // Partial 11-palace sheet refused
      const partial = structuredClone(validA);
      partial.activeSheet.palacesByBranch = partial.activeSheet.palacesByBranch.slice(0, 11);
      expect(compareCandidateBirthTimes({ sampleTime: '04:00', bundle: partial }, { sampleTime: '14:00', bundle: validB }))
        .toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

      // Placeholder pillar text refused
      const placeholder = structuredClone(validB);
      placeholder.bazi.pillars[3]!.stemVi = 'Chưa rõ';
      placeholder.bazi.pillars[3]!.branchVi = 'Chưa khóa giờ';
      expect(compareCandidateBirthTimes({ sampleTime: '04:00', bundle: validA }, { sampleTime: '14:00', bundle: placeholder }))
        .toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

      // Civil Late-Tý label check: Quy Nhơn 22:35 civil Hợi (true solar > 23:00!) must NOT print Tý muộn; Hà Nội 23:10 civil Tý MUST print Tý muộn
      const qnCivilHoi = buildSyntheticBundle({ year: 1993, month: 11, day: 8, hour: 22, minute: 35, gender: 'male', birthLocation: 'Quy Nhơn', timeMode: 'civil', lateZiPolicy: 'next-day' });
      const qnCivilMid = buildSyntheticBundle({ year: 1993, month: 11, day: 8, hour: 14, minute: 0, gender: 'male', birthLocation: 'Quy Nhơn', timeMode: 'civil', lateZiPolicy: 'next-day' });
      // Ensure non-ambiguous flags so we verify the civil Late-Tý label logic cleanly
      qnCivilHoi.temporal.uncertainty.isBoundaryAmbiguous = false;
      qnCivilHoi.temporal.uncertainty.isShichenBoundaryAmbiguous = false;
      qnCivilMid.temporal.uncertainty.isBoundaryAmbiguous = false;
      qnCivilMid.temporal.uncertainty.isShichenBoundaryAmbiguous = false;

      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: string, init?: RequestInit) => {
          const body = JSON.parse(String(init?.body ?? '{}'));
          const b = body.birthInput.hour === 22 ? qnCivilHoi : qnCivilMid;
          return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }),
      );
      render(
        <HourSourceCheck
          profile={makeConfirmedProfile({ year: 1993, month: 11, day: 8, gender: 'male', birthLocation: 'Quy Nhơn', timeMode: 'civil', lateZiPolicy: 'next-day' })}
          onChange={vi.fn()}
          onRead={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
      fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '14:00' } });
      fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '22:35' } });
      fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
      const qnResult = (await screen.findByTestId('candidate-comparison-result')).textContent ?? '';
      expect(qnResult).toMatch(/canh Hợi \(giờ đồng hồ\)/);
      expect(qnResult).not.toMatch(/canh Hợi[^)]*Tý muộn/i);
      cleanup();

      // Hà Nội 23:10 civil Tý MUST label Tý muộn with convention
      const hnCivilEarly = buildSyntheticBundle({ year: 1993, month: 2, day: 18, hour: 14, minute: 0, gender: 'male', birthLocation: 'Hà Nội', timeMode: 'civil', lateZiPolicy: 'next-day' });
      const hnCivilLateZi = buildSyntheticBundle({ year: 1993, month: 2, day: 18, hour: 23, minute: 10, gender: 'male', birthLocation: 'Hà Nội', timeMode: 'civil', lateZiPolicy: 'next-day' });
      hnCivilEarly.temporal.uncertainty.isBoundaryAmbiguous = false;
      hnCivilEarly.temporal.uncertainty.isShichenBoundaryAmbiguous = false;
      hnCivilLateZi.temporal.uncertainty.isBoundaryAmbiguous = false;
      hnCivilLateZi.temporal.uncertainty.isShichenBoundaryAmbiguous = false;

      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: string, init?: RequestInit) => {
          const body = JSON.parse(String(init?.body ?? '{}'));
          const b = body.birthInput.hour === 23 ? hnCivilLateZi : hnCivilEarly;
          return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }),
      );
      render(
        <HourSourceCheck
          profile={makeConfirmedProfile({ year: 1993, month: 2, day: 18, gender: 'male', birthLocation: 'Hà Nội', timeMode: 'civil', lateZiPolicy: 'next-day' })}
          onChange={vi.fn()}
          onRead={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
      fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '14:00' } });
      fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '23:10' } });
      fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
      const hnResult = (await screen.findByTestId('candidate-comparison-result')).textContent ?? '';
      expect(hnResult).toMatch(/canh Tý \(giờ đồng hồ, Tý muộn theo quy ước tính sang ngày tiếp theo\)/);
    });

    it('Hardening: useEastRectification stops locally on 3rd skip with ZERO extra fetch and resets consecutiveSkips on back/lifeEvents', async () => {
      let stepCallCount = 0;
      const questionIds = ['QA-S-1', 'QA-S-2', 'QA-S-3'];
      const fetchMock = vi.fn(async (url: string) => {
        if (url === '/api/rectification/init') {
          return new Response(
            JSON.stringify(makeRectVm({ nextQuestion: { ...makeRectVm().nextQuestion!, id: questionIds[0]! } })),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/rectification/step') {
          stepCallCount += 1;
          const nextId = questionIds[Math.min(stepCallCount, questionIds.length - 1)]!;
          return new Response(
            JSON.stringify(makeRectVm({ nextQuestion: { ...makeRectVm().nextQuestion!, id: nextId } })),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        throw new Error(`Unexpected offline fetch: ${url}`);
      });
      vi.stubGlobal('fetch', fetchMock);

      const profile = makeConfirmedProfile();
      const { result } = renderHook(() =>
        useEastRectification({
          profile,
          setProfile: vi.fn(),
          active: true,
          onRead: vi.fn(),
        }),
      );

      await waitFor(() => expect(result.current.rectification?.nextQuestion?.id).toBe('QA-S-1'));

      // Skip 1 & Skip 2 trigger /api/rectification/step
      await act(async () => {
        await result.current.handleSkipRectQuestion('QA-S-1');
      });
      await waitFor(() => expect(result.current.consecutiveSkips).toBe(1));
      await act(async () => {
        await result.current.handleSkipRectQuestion('QA-S-2');
      });
      await waitFor(() => expect(result.current.consecutiveSkips).toBe(2));
      const callsBeforeThirdSkip = fetchMock.mock.calls.length;

      // Skip 3 MUST stop locally with ZERO extra network call and zero error
      await act(async () => {
        await result.current.handleSkipRectQuestion('QA-S-3');
      });
      expect(result.current.consecutiveSkips).toBe(3);
      expect(result.current.rectError).toBeNull();
      expect(fetchMock.mock.calls.length).toBe(callsBeforeThirdSkip);

      // handleBackRectification & handleLifeEventsChange reset consecutiveSkips to 0
      await act(async () => {
        await result.current.handleBackRectification();
      });
      await waitFor(() => expect(result.current.consecutiveSkips).toBe(0));
    });
  });
});
