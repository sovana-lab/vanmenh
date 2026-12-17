/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { Step2Rectification, type ExtendedRectificationViewModel } from '../src/components/Step2Rectification';
import { compareCandidateBirthTimes } from '../src/components/plain-reading/candidateBirthTimeComparison';
import { Result, getFriendlyQuestionCopy } from '../src/components/rectification/Result';
import { EastStudioWorkspace, type EastStudioWorkspaceProps } from '../src/east/EastStudioWorkspace';
import { useEastRectification } from '../src/east/useEastRectification';
import * as api from '../src/lib/apiClient';
import { BRANCHES_VI } from '../src/lib/constants';
import { SHICHEN_TIME_RANGES } from '../src/lib/starMetadata';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { DEFAULT_WORKSPACE_PREFS } from '../src/lib/workspacePrefs';
import type { WebCandidateChartSummary, WebFullBundle, WebRectificationViewModel } from '../src/types/viewModels';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let computeServerChartBundle: any;
let buildReadingDocumentForBundle: any;
let buildReadingEvidencePacket: any;

beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const readingModule = new URL('../../../api/_lib/readingEvidenceBuilder.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  ({ buildReadingDocumentForBundle, buildReadingEvidencePacket } = await import(/* @vite-ignore */ readingModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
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
  timeMode?: 'civil' | 'true-solar';
  lateZiPolicy?: 'next-day' | 'current-day';
}): WebFullBundle {
  const birthInput = {
    id: 'gen14-synthetic',
    fullName: '',
    gender: params.gender ?? 'male',
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour,
    minute: params.minute ?? 0,
    birthLocation: params.birthLocation ?? 'Hà Nội',
    currentLocation: '',
    calendarMode: 'VN_HISTORICAL' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: params.lateZiPolicy ?? 'next-day',
    timeMode: params.timeMode ?? 'civil',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech' as const,
  };
  const res = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 0, 1),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  const readingDocument = buildReadingDocumentForBundle(res.bundle, undefined, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
    targetYear: birthInput.targetYear,
  });
  return { ...res.bundle, readingDocument } as WebFullBundle;
}

function makeConfirmedProfile(patch: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: false,
    year: 1995,
    month: 6,
    day: 15,
    gender: 'male',
    birthLocation: 'Hà Nội',
    calendarMode: 'VN_HISTORICAL',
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

function buildMockRectVm(overrides: Partial<ExtendedRectificationViewModel> = {}): ExtendedRectificationViewModel {
  const summaries: WebCandidateChartSummary[] = BRANCHES_VI.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi: `Giờ ${branchVi}`,
    timeRangeLabel: SHICHEN_TIME_RANGES[idx] ?? '00:00–01:59',
    probPct: idx === 2 ? 48.0 : idx === 6 ? 26.0 : 2.36,
    cucNameVi: 'Thủy Nhị Cục',
    menhMajorsVi: 'Thái Dương (Miếu)',
    thanPalaceNameVi: 'Phúc Đức',
    quanLocMajorsVi: 'Thiên Lương (Đắc)',
    taiBachMajorsVi: 'Thái Âm (Vượng)',
    phuTheMajorsVi: 'Thiên Đồng (Đắc)',
    hourPillarVi: `Đinh ${branchVi}`,
    hourTenGodVi: 'Chính Tài',
  }));
  return {
    ...createMockRectification('IN_PROGRESS', 'UNKNOWN'),
    askedCount: 0,
    maxQuestions: 6,
    topBranchIndex: 2,
    topProbabilityPct: 48.0,
    top1ToTop2Ratio: 1.85,
    posteriors: summaries.map((s) => ({
      branchIndex: s.branchIndex,
      branchVi: s.branchVi,
      timeRangeLabel: s.timeRangeLabel,
      probPct: s.probPct,
      probMicro: Math.round(s.probPct * 10000),
      isTop: s.branchIndex === 2,
      isBirthInput: s.branchIndex === 6,
    })),
    candidateSummaries: summaries,
    nextQuestion: {
      id: 'RB-U18-01',
      category: 'FAMILY',
      categoryLabelVi: 'Gia đình',
      promptVi: 'Raw prompt for U18-01',
      options: [
        { id: 'U18_Q1_A', labelVi: 'Raw opt A' },
        { id: 'U18_Q1_B', labelVi: 'Raw opt B' },
      ],
    },
    answeredHistory: [],
    ...overrides,
  };
}

function buildWorkspaceProps(overrides: Partial<EastStudioWorkspaceProps> = {}): EastStudioWorkspaceProps {
  return {
    isDesktop: true,
    isDemoChart: false,
    primaryTab: 'cong-cu',
    studioTier: 'plain',
    onSelectStudioTier: vi.fn(),
    onSelectStudioView: vi.fn(),
    section: 'bat-tu',
    onChangeSection: vi.fn(),
    toolSubTab: 'khao-gio',
    hasRealBirthDate: true,
    isInvariantBundle: true,
    profile: makeConfirmedProfile(),
    setProfile: vi.fn(),
    bundle: createMockBundle('saigon-1968', { invariantIntersection: true }),
    bundleLoading: false,
    bundleError: null,
    rectification: null,
    rectError: null,
    rectAnswers: [],
    rectLifeEvents: [],
    effectiveRectStatus: 'INVARIANT_INTERSECTION',
    userAge: 31,
    castMode: 'mai-hoa',
    savedProfilesCount: 0,
    selectedBranch: null,
    setSelectedBranch: vi.fn(),
    palaceDrawerNonce: 0,
    inspectorTab: 'tong-quan',
    setInspectorTab: vi.fn(),
    isInspectorFocused: false,
    setIsInspectorFocused: vi.fn(),
    showDualDiff: false,
    setShowDualDiff: vi.fn(),
    readingMode: 'plain',
    workspacePrefs: DEFAULT_WORKSPACE_PREFS,
    setWorkspacePrefs: vi.fn(),
    shareOpen: false,
    setShareOpen: vi.fn(),
    shareMaskName: false,
    setShareMaskName: vi.fn(),
    copiedUrlToast: false,
    copiedDossierToast: false,
    copiedAiPromptToast: false,
    feedbackChartContext: null,
    onUpdateProfile: vi.fn(),
    onRetryBundle: vi.fn(),
    onRetryRectification: vi.fn(),
    onBackRectification: vi.fn(),
    rectBusy: false,
    consecutiveSkips: 0,
    onSelectToolSubTab: vi.fn(),
    onCastMaiHoa: vi.fn(),
    onCastThreeCoins: vi.fn(),
    onReplayLiuyaoLines: vi.fn(),
    onAnswerRectQuestion: vi.fn(),
    onSkipRectQuestion: vi.fn(),
    onLifeEventsChange: vi.fn(),
    onHeadToHeadChoice: vi.fn(),
    onConfirmHospitalHour: vi.fn(),
    onManualLockBranch: vi.fn(),
    onResetRectification: vi.fn(),
    onProceedToReading: vi.fn(),
    onReadGeneral: vi.fn(),
    onInspectPalace: vi.fn(),
    onGoToRectification: vi.fn(),
    onToggleSilo: vi.fn(),
    onChangeTargetYear: vi.fn(),
    onChangeReadingMode: vi.fn(),
    onOpenGlossary: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenPoster: vi.fn(),
    onOpenXRay: vi.fn(),
    onOpenProfileDialog: vi.fn(),
    onCopyShareUrl: vi.fn(),
    onCopyTextDossier: vi.fn(),
    onCopyAiMasterPrompt: vi.fn(),
    ...overrides,
  };
}

describe('Gen-14 Phase 1: candidateBirthTimeComparison & HourSourceCheck upgrades', () => {
  it('compares 4 palaces (Mệnh, Thân with thanPalaceName, Quan Lộc, Phu Thê) and falls back cleanly across chapters and groundedReadings', () => {
    const sampleA = buildSyntheticBundle({ year: 1995, month: 6, day: 15, hour: 2, minute: 0 });
    const sampleB = buildSyntheticBundle({ year: 1995, month: 6, day: 15, hour: 10, minute: 0 });
    const snapshotA = structuredClone(sampleA);
    const snapshotB = structuredClone(sampleB);

    const res = compareCandidateBirthTimes(
      { sampleTime: '02:00', bundle: sampleA },
      { sampleTime: '10:00', bundle: sampleB },
    );
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') throw new Error(res.reason);

    expect(res.rows.map((r) => r.palace)).toEqual(['Mệnh', 'Thân', 'Quan Lộc', 'Phu Thê']);
    const menh = res.rows[0]!;
    const than = res.rows[1]!;
    const menhA = sampleA.activeSheet.palacesByBranch.find((p) => p.isMenh);
    const thanA = sampleA.activeSheet.palacesByBranch.find((p) => p.isThan);
    const thanB = sampleB.activeSheet.palacesByBranch.find((p) => p.isThan);

    expect(menh.first.cungChi).toBe(menhA?.branchVi);
    expect(menh.first.evidence.length).toBeGreaterThan(0);
    expect(than.first.cungChi).toBe(thanA?.branchVi);
    expect(than.first.thanPalaceName).toBe(thanA?.palaceName);
    expect(than.second.cungChi).toBe(thanB?.branchVi);
    expect(than.second.thanPalaceName).toBe(thanB?.palaceName);

    // Fallback check when palaceDetailsByBranch is stripped -> uses chapter 'ban-than' / 'nghe' / 'tinh-cam'
    const chapterFallbackA = structuredClone(sampleA);
    chapterFallbackA.readingDocument = {
      ...chapterFallbackA.readingDocument!,
      palaceDetailsByBranch: {},
    };
    const fallbackRes = compareCandidateBirthTimes(
      { sampleTime: '02:00', bundle: chapterFallbackA },
      { sampleTime: '10:00', bundle: sampleB },
    );
    expect(fallbackRes.status).toBe('ok');
    if (fallbackRes.status !== 'ok') throw new Error(fallbackRes.reason);
    expect(fallbackRes.rows[0]!.first.evidence.length).toBeGreaterThan(0);

    // GroundedReadings fallback check when readingDocument is absent
    const groundedA = structuredClone(sampleA);
    delete groundedA.readingDocument;
    groundedA.groundedReadings = {
      'ban-than': { packet: buildReadingEvidencePacket(sampleA, 'ban-than') },
      'nghe-nghiep': { packet: buildReadingEvidencePacket(sampleA, 'nghe-nghiep') },
      'phu-the': { packet: buildReadingEvidencePacket(sampleA, 'phu-the') },
    } as WebFullBundle['groundedReadings'];
    const groundedRes = compareCandidateBirthTimes(
      { sampleTime: '02:00', bundle: groundedA },
      { sampleTime: '10:00', bundle: sampleB },
    );
    expect(groundedRes.status).toBe('ok');
    if (groundedRes.status !== 'ok') throw new Error(groundedRes.reason);
    expect(groundedRes.rows[0]!.first.evidence.length).toBeGreaterThan(0);

    // Input bundles remain unmutated
    expect(sampleA).toEqual(snapshotA);
    expect(sampleB).toEqual(snapshotB);
  });

  it('supports overnight 23:00–01:00 wrap with post-midnight labels, overnight notice, and keeps reversed daytime ranges invalid', () => {
    render(<HourSourceCheck profile={makeConfirmedProfile()} onChange={vi.fn()} onRead={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng giờ/i }));

    // Reversed daytime range 08:10 -> 06:30 stays invalid
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '08:10' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '06:30' } });
    expect(screen.queryByTestId('overnight-range-notice')).toBeNull();
    expect(screen.queryByTestId('family-range-result')).toBeNull();
    expect(screen.queryByRole('button', { name: 'So sánh hai mốc' })).toBeNull();

    // Overnight 23:00 -> 01:00 wraps modulo 1440 cleanly
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '23:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '01:00' } });
    expect(screen.getByTestId('overnight-range-notice')).toBeTruthy();
    const rangeText = screen.getByTestId('family-range-result').textContent ?? '';
    expect(rangeText).toMatch(/Tý 23:00–23:59/);
    expect(rangeText).toMatch(/Tý muộn: quy ước ngày sinh có thể khác/);
    expect(rangeText).toMatch(/Tý 00:00–00:59 \(qua nửa đêm\)/);
    expect(rangeText).toMatch(/Sửu 01:00–01:00 \(qua nửa đêm\)/);
    expect(screen.getByRole('button', { name: 'So sánh hai mốc' })).toBeTruthy();
  });

  it('renders Lunar Date + Tiết Khí banner from bundle or profile fallback including leap month tag', () => {
    const mockBundle = createMockBundle('saigon-1968');
    mockBundle.temporal.lunarActive = {
      ...mockBundle.temporal.lunarActive,
      lunarDay: 12,
      lunarMonth: 8,
      lunarYear: 1995,
      isLeapMonth: true,
    };
    mockBundle.temporal.solarTerm = {
      ...mockBundle.temporal.solarTerm,
      termNameVi: 'Bạch Lộ',
    };
    const { rerender } = render(
      <HourSourceCheck
        profile={makeConfirmedProfile({ year: 1995, month: 10, day: 6 })}
        bundle={mockBundle}
        onChange={vi.fn()}
        onRead={vi.fn()}
      />,
    );
    const banner = screen.getByTestId('hour-source-lunar-banner');
    expect(banner.textContent).toContain('06/10/1995');
    expect(banner.textContent).toContain('12/08/1995 ÂL (tháng nhuận)');
    expect(banner.textContent).toContain('Tiết khí: Bạch Lộ');

    rerender(
      <HourSourceCheck
        profile={makeConfirmedProfile({
          year: 1994,
          month: 5,
          day: 18,
          lunarYear: 1994,
          lunarMonth: 4,
          lunarDay: 8,
          lunarIsLeapMonth: false,
        })}
        bundle={null}
        onChange={vi.fn()}
        onRead={vi.fn()}
      />,
    );
    const fallbackBanner = screen.getByTestId('hour-source-lunar-banner');
    expect(fallbackBanner.textContent).toContain('18/05/1994');
    expect(fallbackBanner.textContent).toContain('08/04/1994 ÂL');
    expect(fallbackBanner.textContent).not.toContain('tháng nhuận');
  });

  it('shows late-zi-next-day-warning for 23:xx civil and 22:xx true-solar while obeying forbidden-copy & single civil-guide rules', () => {
    const { rerender } = render(
      <HourSourceCheck
        profile={makeConfirmedProfile({ timeMode: 'civil' })}
        onChange={vi.fn()}
        onRead={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Giờ ghi trong hồ sơ/i }));
    fireEvent.change(screen.getByLabelText('Giờ'), { target: { value: '22' } });
    expect(screen.queryByTestId('late-zi-next-day-warning')).toBeNull();
    fireEvent.change(screen.getByLabelText('Giờ'), { target: { value: '23' } });
    expect(screen.getByTestId('late-zi-next-day-warning').textContent).toMatch(/tính sang ngày tiếp theo/i);

    // Switch to true-solar -> 22h triggers warning in Record mode and 22:xx triggers in Family mode
    rerender(
      <HourSourceCheck
        profile={makeConfirmedProfile({ timeMode: 'true-solar' })}
        onChange={vi.fn()}
        onRead={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText('Giờ'), { target: { value: '22' } });
    expect(screen.getByTestId('late-zi-next-day-warning').textContent).toMatch(/22:xx/);

    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng giờ/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '22:15' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '22:45' } });
    expect(screen.getByTestId('late-zi-next-day-warning')).toBeTruthy();
    expect(screen.getAllByText(/chỉ là hướng dẫn.*giờ đồng hồ/i)).toHaveLength(1);
    expect(document.body.textContent ?? '').not.toMatch(/%|mốc cuộc đời|bỏ qua câu hỏi|xếp hạng|khả năng cao nhất/i);
  });

  it('names boundary endpoints on ±15m error, offers one-tap ±20m mid-canh shift without mutating profile, then compares 4 palaces cleanly', async () => {
    const cache = new Map<string, WebFullBundle>();
    const getChart = (h: number, m: number) => {
      const k = `${h}:${m}`;
      if (!cache.has(k)) {
        cache.set(k, buildSyntheticBundle({ year: 1998, month: 7, day: 4, hour: h, minute: m }));
      }
      return cache.get(k)!;
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url !== '/api/chart/bundle') throw new Error(`Unexpected URL ${url}`);
        const body = JSON.parse(String(init?.body ?? '{}'));
        const b = getChart(body.birthInput.hour, body.birthInput.minute);
        return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }),
    );

    const onChange = vi.fn();
    const onRead = vi.fn();
    const profile = makeConfirmedProfile({ year: 1998, month: 7, day: 4 });
    render(<HourSourceCheck profile={profile} onChange={onChange} onRead={onRead} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng giờ/i }));

    // 03:15 is near 03:00 boundary; 14:00 is mid-canh
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '03:15' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '14:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

    const errBox = await screen.findByTestId('candidate-comparison-error');
    expect(errBox.textContent).toMatch(/^Không thể so sánh:.*03:15/);
    expect(errBox.textContent).not.toContain('mốc 14:00');
    const shiftBtn = screen.getByTestId('boundary-shift-20m-btn');
    expect(shiftBtn.textContent).toContain('Dịch ±20 phút vào giữa canh (03:35–14:00)');
    expect(shiftBtn.className).toContain('min-h-[44px]');

    fireEvent.click(shiftBtn);
    expect((screen.getByLabelText('Từ giờ') as HTMLInputElement).value).toBe('03:35');
    expect((screen.getByLabelText('Đến giờ') as HTMLInputElement).value).toBe('14:00');
    expect(onChange).not.toHaveBeenCalled();
    expect(onRead).not.toHaveBeenCalled();

    // Now run comparison on shifted mid-canh endpoints 03:35 vs 14:00
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    const resBox = await screen.findByTestId('candidate-comparison-result');
    expect(screen.getByTestId('candidate-row-menh')).toBeTruthy();
    const thanRow = screen.getByTestId('candidate-row-than');
    expect(thanRow.textContent).toMatch(/\(Thân cư /);
    expect(screen.getByTestId('candidate-row-quan-loc')).toBeTruthy();
    expect(screen.getByTestId('candidate-row-phu-the')).toBeTruthy();
    expect(screen.getByTestId('candidate-row-bazi')).toBeTruthy();
    expect(resBox.textContent).toContain('Chính tinh:');
    expect(resBox.textContent).not.toMatch(/^(?:I|II|III)\.\d+ — /m);
    expect(resBox.textContent).not.toMatch(/%|mốc cuộc đời|bỏ qua câu hỏi|xếp hạng|khả năng cao nhất/i);
  });

  it('polishes a11y attributes, clears validation errors on edit, and shows opt-in Bayesian CTA only when provided', () => {
    const onOpenBayesian = vi.fn();
    const { rerender } = render(
      <HourSourceCheck
        profile={makeConfirmedProfile()}
        onChange={vi.fn()}
        onRead={vi.fn()}
        onOpenBayesianRectification={onOpenBayesian}
      />,
    );

    const bayesianBtn = screen.getByTestId('open-bayesian-rectification-btn');
    expect(bayesianBtn.textContent).toBe('Đối chiếu mốc đời thực (5–6 câu hỏi)');
    expect(bayesianBtn.className).toContain('min-h-[44px]');
    fireEvent.click(bayesianBtn);
    expect(onOpenBayesian).toHaveBeenCalledOnce();

    const recordBtn = screen.getByRole('button', { name: 'Giờ ghi trong hồ sơ' });
    const familyBtn = screen.getByRole('button', { name: 'Người nhà nhớ khoảng giờ' });
    const unknownBtn = screen.getByRole('button', { name: 'Chưa biết giờ' });
    expect(recordBtn.getAttribute('aria-pressed')).toBe('false');
    expect(familyBtn.getAttribute('aria-pressed')).toBe('false');
    expect(unknownBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(recordBtn);
    expect(recordBtn.getAttribute('aria-pressed')).toBe('true');
    expect(recordBtn.className).toContain('font-semibold');

    const hourInput = document.getElementById('hour-source-clock-hour') as HTMLInputElement;
    const minuteInput = document.getElementById('hour-source-clock-minute') as HTMLInputElement;
    expect(hourInput).toBe(screen.getByLabelText('Giờ'));
    expect(minuteInput).toBe(screen.getByLabelText('Phút'));
    expect(hourInput.maxLength).toBe(2);
    expect(hourInput.min).toBe('0');
    expect(hourInput.max).toBe('23');
    expect(minuteInput.maxLength).toBe(2);
    expect(minuteInput.min).toBe('0');
    expect(minuteInput.max).toBe('59');

    // Trigger validation error, then clear on edit
    fireEvent.click(screen.getByRole('button', { name: 'Dùng giờ đã nhập' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.change(hourInput, { target: { value: '8' } });
    expect(screen.queryByRole('alert')).toBeNull();

    // Without onOpenBayesianRectification prop, CTA is omitted
    rerender(<HourSourceCheck profile={makeConfirmedProfile()} onChange={vi.fn()} onRead={vi.fn()} />);
    expect(screen.queryByTestId('open-bayesian-rectification-btn')).toBeNull();
  });
});

describe('Gen-14 Phase 2: Opt-in Bayesian flow, useEastRectification fixes, Step2 back & Result copy sync', () => {
  it('EastStudioWorkspace keeps khao-gio zero auto-init, mounts opt-in Bayesian phase on click, and resets phase cleanly', async () => {
    const onRetryRectification = vi.fn();
    const onResetRectification = vi.fn();
    const rectVm = buildMockRectVm({ status: 'LOCKED', askedCount: 5 });

    const baseProps = buildWorkspaceProps({
      rectification: null,
      onRetryRectification,
      onResetRectification,
    });
    const { rerender } = render(<EastStudioWorkspace {...baseProps} />);

    // 1. Zero auto-init on entry
    expect(screen.getByTestId('hour-source-check')).toBeTruthy();
    expect(screen.getByTestId('open-bayesian-rectification-btn')).toBeTruthy();
    expect(onRetryRectification).not.toHaveBeenCalled();

    // 2. Opt-in click triggers init and opens bayesian phase
    fireEvent.click(screen.getByTestId('open-bayesian-rectification-btn'));
    expect(onRetryRectification).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('khao-gio-bayesian-phase')).toBeTruthy();
    expect(screen.getByTestId('back-to-hour-source-btn')).toBeTruthy();

    // 3. Once rectification arrives, lazy Step2Rectification renders and Làm lại runs reset + re-init
    rerender(<EastStudioWorkspace {...baseProps} rectification={rectVm} />);
    const resetBtn = await screen.findByRole('button', { name: 'Làm lại' });
    fireEvent.click(resetBtn);
    expect(onResetRectification).toHaveBeenCalledTimes(1);
    expect(onRetryRectification).toHaveBeenCalledTimes(2);

    // 4. Back button returns to HourSourceCheck
    fireEvent.click(screen.getByTestId('back-to-hour-source-btn'));
    expect(screen.getByTestId('hour-source-check')).toBeTruthy();

    // 5. No opt-in button when hasRealBirthDate is false
    rerender(<EastStudioWorkspace {...baseProps} hasRealBirthDate={false} />);
    expect(screen.queryByTestId('open-bayesian-rectification-btn')).toBeNull();
  });

  it('useEastRectification clears hourOrigin on reset and trims consecutiveSkips properly on handleBackRectification', async () => {
    const mockQ = (id: string): WebRectificationViewModel => ({
      ...buildMockRectVm(),
      nextQuestion: {
        id,
        category: 'FAMILY',
        categoryLabelVi: 'Gia đình',
        promptVi: `Prompt ${id}`,
        options: [
          { id: `${id}_A`, labelVi: 'A' },
          { id: `${id}_B`, labelVi: 'B' },
        ],
      },
    });
    vi.spyOn(api, 'initRectification').mockResolvedValue(mockQ('Q1'));
    const stepSpy = vi.spyOn(api, 'stepRectification').mockImplementation(async (_in, answers, _sig, opts) => {
      const skippedCount = opts?.skippedQuestionIds?.length ?? 0;
      return mockQ(`Q${answers.length + skippedCount + 1}`);
    });

    let currentProfile = makeConfirmedProfile({ lockedShichenBranch: 4, hourOrigin: 'estimated' });
    const setProfile = vi.fn((updater: BirthProfileState | ((prev: BirthProfileState) => BirthProfileState)) => {
      currentProfile = typeof updater === 'function' ? updater(currentProfile) : updater;
    });

    const { result, rerender } = renderHook(
      ({ p }: { p: BirthProfileState }) =>
        useEastRectification({
          profile: p,
          setProfile,
          active: true,
          onRead: vi.fn(),
        }),
      { initialProps: { p: currentProfile } },
    );

    await waitFor(() => expect(result.current.rectification?.nextQuestion?.id).toBe('Q1'));

    // Answer Q1, then skip Q2 & Q3 & Q4 (3 consecutive skips -> local stop)
    await act(async () => {
      await result.current.handleAnswerRectQuestion('Q1', 'Q1_A');
    });
    await act(async () => {
      await result.current.handleSkipRectQuestion('Q2');
    });
    await act(async () => {
      await result.current.handleSkipRectQuestion('Q3');
    });
    const callsBefore3rdSkip = stepSpy.mock.calls.length;
    await act(async () => {
      await result.current.handleSkipRectQuestion('Q4');
    });
    expect(result.current.consecutiveSkips).toBe(3);
    expect(stepSpy.mock.calls.length).toBe(callsBefore3rdSkip);

    // handleBackRectification after skips trims the 3 consecutive skippedQuestionIds and keeps Q1 answer
    await act(async () => {
      await result.current.handleBackRectification();
    });
    expect(result.current.consecutiveSkips).toBe(0);
    expect(result.current.rectAnswers).toEqual([{ questionId: 'Q1', optionId: 'Q1_A' }]);
    const lastOpts = stepSpy.mock.calls.at(-1)?.[3];
    expect(lastOpts?.skippedQuestionIds).toEqual([]);

    // handleResetRectification clears hourOrigin alongside lockedShichenBranch & hospitalVerifiedHour
    act(() => {
      result.current.handleResetRectification();
    });
    expect(currentProfile.lockedShichenBranch).toBeNull();
    expect(currentProfile.hospitalVerifiedHour).toBe(false);
    expect(currentProfile.hourOrigin).toBeUndefined();

    // Retry right after reset re-inits cleanly when profile key updates
    const initCountBefore = vi.mocked(api.initRectification).mock.calls.length;
    act(() => {
      void result.current.retryRectification();
    });
    rerender({ p: currentProfile });
    await waitFor(() => expect(vi.mocked(api.initRectification).mock.calls.length).toBeGreaterThan(initCountBefore));
  });

  it('Step2Rectification keeps Quay lại visible after 3 consecutive skips and Result syncs answeredHistory with friendly copy', () => {
    const onBack = vi.fn();
    const vm = buildMockRectVm({
      status: 'LOCKED',
      askedCount: 2,
      answeredHistory: [
        {
          questionId: 'RB-U18-01',
          promptVi: 'RAW SERVER PROMPT U18-01',
          answerId: 'U18_Q1_A',
          answerLabelVi: 'RAW SERVER OPT A',
        },
        {
          questionId: 'UNKNOWN-ID-99',
          promptVi: 'Server fallback prompt',
          answerId: 'UNK_A',
          answerLabelVi: 'Server fallback label',
        },
      ],
    });

    const { rerender } = render(
      <Step2Rectification
        rectification={vm}
        consecutiveSkips={3}
        userAge={31}
        birthInputBranch={2}
        hourCertaintyMode="UNKNOWN"
        onBack={onBack}
        onAnswerQuestion={vi.fn()}
        onSkipQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedStep3={vi.fn()}
        onReadGeneral={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Đọc theo ngày sinh/i })).toBeTruthy();
    const backBtn = screen.getByRole('button', { name: /Quay lại/i });
    fireEvent.click(backBtn);
    expect(onBack).toHaveBeenCalledOnce();

    // Verify Result Evidence uses getFriendlyQuestionCopy
    const friendly = getFriendlyQuestionCopy({
      questionId: 'RB-U18-01',
      answerId: 'U18_Q1_A',
      promptVi: 'RAW SERVER PROMPT U18-01',
      answerLabelVi: 'RAW SERVER OPT A',
    });
    expect(friendly.promptVi).not.toBe('RAW SERVER PROMPT U18-01');
    expect(friendly.answerLabelVi).not.toBe('RAW SERVER OPT A');

    rerender(
      <Result
        rectification={vm}
        userAge={31}
        birthInputBranch={2}
        hourCertaintyMode="UNKNOWN"
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedStep3={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Xem chi tiết đối chiếu' }));
    const trace = screen.getByTestId('rectification-evidence-trace');
    expect(trace.textContent).toContain(friendly.promptVi);
    expect(trace.textContent).toContain(friendly.answerLabelVi);
    expect(trace.textContent).not.toContain('RAW SERVER PROMPT U18-01');
    expect(trace.textContent).toContain('Server fallback prompt');
    expect(trace.textContent).toContain('Server fallback label');
  });
});
