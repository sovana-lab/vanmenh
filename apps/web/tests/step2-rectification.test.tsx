import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Step2Rectification, type ExtendedRectificationViewModel } from '../src/components/Step2Rectification';
import * as api from '../src/lib/apiClient';
import { BRANCHES_VI } from '../src/lib/constants';
import { SHICHEN_TIME_RANGES } from '../src/lib/starMetadata';
import type { WebCandidateChartSummary } from '../src/types/viewModels';

function buildCandidateSummaries(topBranchIndex = 2): WebCandidateChartSummary[] {
  return BRANCHES_VI.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi: `Giờ ${branchVi}`,
    timeRangeLabel: SHICHEN_TIME_RANGES[idx] ?? '00:00–01:59',
    probPct: idx === topBranchIndex ? 46.5 : idx === 6 ? 28.0 : idx === 9 ? 10.5 : 1.67,
    cucNameVi: idx % 2 === 0 ? 'Thủy Nhị Cục' : 'Mộc Tam Cục',
    menhMajorsVi: idx === topBranchIndex ? 'Thiên Cơ (Miếu)' : `Tử Vi (${branchVi})`,
    thanPalaceNameVi: idx % 2 === 0 ? 'Quan Lộc' : 'Tài Bạch',
    quanLocMajorsVi: 'Thiên Lương (Vượng)',
    taiBachMajorsVi: 'Thái Âm (Miếu)',
    phuTheMajorsVi: 'Thiên Đồng (Đắc)',
    hourPillarVi: `Giáp ${branchVi}`,
    hourTenGodVi: 'Thiên Ấn',
  }));
}

function buildMockRectification(
  withChallenge = true,
): ExtendedRectificationViewModel {
  const summaries = buildCandidateSummaries(2);
  return {
    status: 'IN_PROGRESS',
    hourCertaintyMode: 'UNKNOWN',
    entropyBits: 1.85,
    initialEntropyBits: 3.58,
    askedCount: 4,
    maxQuestions: 8,
    topBranchIndex: 2,
    topProbabilityPct: 46.5,
    top1ToTop2Ratio: 1.66,
    posteriors: summaries.map((c) => ({
      branchIndex: c.branchIndex,
      branchVi: c.branchVi,
      timeRangeLabel: c.timeRangeLabel,
      probPct: c.probPct,
      probMicro: Math.round(c.probPct * 10000),
      isTop: c.branchIndex === 2,
      isBirthInput: c.branchIndex === 6,
    })),
    candidateSummaries: summaries,
    nextQuestion: {
      id: 'Q-05',
      category: 'PERSONALITY_SHADOW',
      categoryLabelVi: 'Tính cách & Điểm yếu cốt lõi',
      promptVi: 'Khi gặp áp lực công việc lớn, phản xạ đầu tiên của bạn thường là gì?',
      options: [
        { id: 'opt-1', labelVi: 'Phân tích lại kế hoạch từng bước' },
        { id: 'opt-2', labelVi: 'Hành động quyết liệt ngay lập tức' },
      ],
    },
    answeredHistory: [
      {
        questionId: 'Q-01',
        promptVi: 'Phong cách giao tiếp của bạn?',
        answerId: 'a1',
        answerLabelVi: 'Điềm tĩnh, quan sát trước khi nói',
      },
    ],
    invariantSummaryVi: null,
    headToHeadChallenge: withChallenge
      ? {
          id: 'h2h-2-vs-6',
          promptVi: 'Hai chân dung dưới đây tương ứng 2 khung giờ dẫn đầu. Chân dung nào giống bạn hơn?',
          optionA: {
            label: 'A',
            strengthsVi: ['Tư duy mạch lạc, giỏi lập kế hoạch dài hạn', 'Điềm tĩnh khi xử lý khủng hoảng'],
            shadowWeaknessesVi: ['Dễ suy nghĩ quá nhiều trước quyết định lớn'],
            lifeContextVi: 'Công việc thiên về chuyên môn sâu, hậu vận vững sau tuổi 30.',
          },
          optionB: {
            label: 'B',
            strengthsVi: ['Quyết đoán, dám xông pha mở đường mới'],
            shadowWeaknessesVi: ['Dễ nóng vội khi gặp tiến độ chậm'],
            lifeContextVi: 'Thường phải tự lực cánh sinh sớm và trải qua ít nhất 1 lần đổi hướng lớn.',
          },
        }
      : null,
  };
}

function propsFor(askedCount: number) {
  return {
    rectification: { ...buildMockRectification(), askedCount },
    userAge: 28, birthInputBranch: 6, showScholarlyXRay: true,
    onHeadToHeadChoice: vi.fn(), onAnswerQuestion: vi.fn(),
    onConfirmHospitalHour: vi.fn(), onManualLockBranch: vi.fn(),
    onResetRectification: vi.fn(), onProceedStep3: vi.fn(),
    onBack: vi.fn(), onReadGeneral: vi.fn(),
  };
}

function click(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function expectBlind() {
  expect(document.body.textContent).not.toMatch(/Giờ (Dần|Ngọ)|03:00|%|Thiên Cơ|1[.,]66/);
  expect(screen.queryByTestId('top-candidates-comparison-grid')).toBeNull();
  expect(screen.queryByTestId('twelve-hour-row-2')).toBeNull();
}

describe('Khảo giờ sinh', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('offers a remembered year immediately and keeps skipping out of answers', () => {
    const props = {
      ...propsFor(0),
      onSkipQuestion: vi.fn(),
      onLifeEventsChange: vi.fn(),
    };
    render(<Step2Rectification {...props} />);
    click(/^Không nhớ \/ Bỏ qua$/);
    expect(props.onSkipQuestion).toHaveBeenCalledWith('Q-05');
    expect(props.onAnswerQuestion).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('Câu 1 / 3');
    click(/^Thêm mốc nhớ rõ$/);
    expect(screen.getByTestId('life-event-year-input')).toBeTruthy();
    expect(screen.queryByTestId('rectification-head-to-head')).toBeNull();
  });

  it('offers date-only reading after three skips even when an older result ranks a branch', () => {
    const props = propsFor(2);
    props.rectification.status = 'LOCKED';
    render(<Step2Rectification {...props} onSkipQuestion={vi.fn()} consecutiveSkips={3} />);
    expect(screen.getByRole('heading', { name: 'Chưa đủ căn cứ để chọn giờ sinh' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Không nhớ|Dùng giờ|So sánh hai/ })).toBeNull();
    click(/^Đọc theo ngày sinh$/);
    expect(props.onReadGeneral).toHaveBeenCalledOnce();
    expect(props.onManualLockBranch).not.toHaveBeenCalled();
  });

  it('shows one prompt even in scholarly mode, preserves ids and delegates undo and exit', () => {
    const props = propsFor(1);
    const { rerender } = render(<Step2Rectification {...props} />);
    expectBlind();
    expect(screen.getByText(/Câu 2/)).toBeTruthy();
    expect(screen.queryByTestId('head-to-head-card-A')).toBeNull();
    expect(screen.queryByText(/Phong cách giao tiếp/)).toBeNull();
    click(/Phân tích lại/);
    expect(props.onAnswerQuestion).toHaveBeenCalledWith('Q-05', 'opt-1');
    click(/Quay lại/);
    expect(props.onBack).toHaveBeenCalledOnce();
    rerender(<Step2Rectification {...props} busy />);
    click(/Phân tích lại/);
    expect(props.onAnswerQuestion).toHaveBeenCalledOnce();
    click(/Đọc phần chung/);
    expect(props.onReadGeneral).toHaveBeenCalledOnce();
    expect(props.onManualLockBranch).not.toHaveBeenCalled();
  });

  it('pauses at three and makes the sixth question optional only for an unknown hour', () => {
    const props = propsFor(3);
    const { rerender } = render(<Step2Rectification {...props} />);
    expectBlind();
    expect(screen.queryByText(/Phân tích lại/)).toBeNull();
    click(/Trả lời thêm/);
    expect(screen.getByText(/Câu 4/)).toBeTruthy();
    rerender(<Step2Rectification {...propsFor(5)} hourCertaintyMode="TIME_WINDOW" />);
    expect(screen.queryByText(/câu thứ 6/)).toBeNull();
    rerender(<Step2Rectification {...propsFor(5)} />);
    click(/Trả lời câu thứ 6/);
    expect(screen.getByText(/Câu 6/)).toBeTruthy();
    rerender(<Step2Rectification {...propsFor(6)} />);
    expectBlind();
    expect(screen.queryByText(/Phân tích lại/)).toBeNull();
    click(/Xem kết quả/);
    expect(screen.getByText(/Chưa đủ căn cứ/)).toBeTruthy();
  });

  it('keeps the optional final A/B blind, consumes it once and offers only two comparisons', () => {
    const props = propsFor(3);
    const { rerender } = render(<Step2Rectification {...props} />);
    click(/Đối chiếu thêm/);
    expectBlind();
    expect(screen.getByTestId('head-to-head-card-A')).toBeTruthy();
    expect(screen.getByTestId('head-to-head-card-B')).toBeTruthy();
    expect(screen.getByText(/Tư duy mạch lạc/)).toBeTruthy();
    expect(screen.getByText(/Dễ suy nghĩ quá nhiều/)).toBeTruthy();
    expect(screen.getByText(/Quyết đoán/)).toBeTruthy();
    fireEvent.click(screen.getByTestId('head-to-head-choose-UNSURE'));
    expect(props.onHeadToHeadChoice).toHaveBeenCalledWith('UNSURE', 'h2h-2-vs-6');
    rerender(<Step2Rectification {...props} rectification={{ ...props.rectification, headToHeadChoice: 'UNSURE' }} />);
    expect(screen.queryByTestId('head-to-head-card-A')).toBeNull();
    expect(screen.queryByText(/Phân tích lại/)).toBeNull();
    expectBlind();
    click(/So sánh hai/);
    expect(screen.getByTestId('top-candidate-card-2')).toBeTruthy();
    expect(screen.getByTestId('top-candidate-card-6')).toBeTruthy();
    expect(screen.queryByTestId('top-candidate-card-9')).toBeNull();
    expect(screen.queryByTestId('all-12-hours-accordion-body')).toBeNull();
    click(/12 khung giờ/);
    expect(screen.getByTestId('all-12-hours-accordion-body').textContent).not.toMatch(/Giờ\s+Giờ/i);
    for (let i = 0; i < 12; i++) expect(screen.getByTestId(`twelve-hour-row-${i}`)).toBeTruthy();
    fireEvent.click(screen.getByTestId('open-candidate-chart-2'));
    expect(props.onManualLockBranch).toHaveBeenCalledWith(2, 'estimated');
  });

  it('respects an early terminal suggestion and requires explicit acceptance', () => {
    const props = propsFor(2);
    props.rectification.status = 'LOCKED';
    props.rectification.topProbabilityPct = 85;
    render(<Step2Rectification {...props} />);
    expect(screen.queryByText(/Phân tích lại/)).toBeNull();
    expect(props.onManualLockBranch).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Đọc phần chung' }).classList.contains('vm-btn-primary')).toBe(true);
    const disclosure = screen.getByText('Xem khung giờ tham khảo');
    const details = disclosure.closest('details')!;
    expect(details.open).toBe(false);
    // JSDOM does not implement the native summary click toggle.
    details.open = true;
    expect(within(details).getByRole('button', { name: /Dùng giờ Dần/ })).toBeTruthy();
    click(/Dùng giờ Dần/);
    expect(props.onManualLockBranch).toHaveBeenCalledWith(2, 'estimated');
    expect(props.onProceedStep3).not.toHaveBeenCalled();
  });

  it('does not recommend an hour when the evidence conflicts or ties', () => {
    const props = propsFor(2);
    props.rectification.status = 'LOCKED';
    props.rectification.top1ToTop2Ratio = 1;
    render(<Step2Rectification {...props} />);
    expect(screen.getByText(/Chưa đủ căn cứ/)).toBeTruthy();
    expectBlind();
    click(/Đọc phần chung/);
    expect(props.onReadGeneral).toHaveBeenCalledOnce();
  });

  it('offers confirmation of the entered hour only when exact', () => {
    const props = propsFor(1);
    const { rerender } = render(<Step2Rectification {...props} />);
    expect(screen.queryByText(/giờ sinh đã nhập/)).toBeNull();
    rerender(<Step2Rectification {...props} hourCertaintyMode="EXACT_TIME" />);
    click(/giờ sinh đã nhập/);
    expect(props.onConfirmHospitalHour).toHaveBeenCalledOnce();
  });
  it('requires an independent verified hour and a deliberate submission for feedback', async () => {
    const send = vi.spyOn(api, 'submitRectificationCalibration').mockResolvedValue({ ok: true });
    const props = propsFor(3);
    render(<Step2Rectification {...props}
      rectification={{ ...props.rectification, headToHeadChoice: 'B' }}
      lifeEvents={[{ year: 2020, category: 'RELOCATION' }]}
      rectAnswers={[{ questionId: 'Q-01', optionId: 'a1' }]} />);
    expect(screen.queryByTestId('rectification-calibration-box')).toBeNull();
    click(/Xem chi tiết đối chiếu/);
    fireEvent.click(screen.getByText(/Góp ý nếu/));
    click(/Gửi góp ý/);
    expect(send).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Giờ đã kiểm chứng/), { target: { value: '0' } });
    expect(send).not.toHaveBeenCalled();
    click(/Gửi góp ý/);
    expect(await screen.findByText('Đã gửi góp ý.')).toBeTruthy();
    click(/Thu gọn chi tiết/);
    click(/Xem chi tiết đối chiếu/);
    fireEvent.click(screen.getByText(/Góp ý nếu/));
    click(/Gửi góp ý/);
    expect(send).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      predictedBranch: 2, trueBranch: 0, isMatch: false, headToHeadChoice: 'B',
      lifeEventCategories: ['RELOCATION'], answers: [{ questionId: 'Q-01', answerId: 'a1' }],
    }));
    expect(props.onManualLockBranch).not.toHaveBeenCalled();
  });

  it('does not pick arbitrary options from an evenly split field', () => {
    const props = propsFor(3);
    for (const row of props.rectification.posteriors) row.probPct = 8.33;
    render(<Step2Rectification {...props} />);
    click(/Xem kết quả/);
    expectBlind();
    expect(screen.queryByText(/So sánh hai/)).toBeNull();
    click(/12 khung giờ/);
    click(/Dùng giờ Hợi/);
    expect(props.onManualLockBranch).toHaveBeenCalledWith(11, 'manual');
  });

  it('switches to narrative mode, supports quick-fill chips, and locks HIGH_CONFIDENCE hour', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        confidenceStatus: 'HIGH_CONFIDENCE',
        topShichen: 2,
        topShichenVi: 'Giờ Dần',
        candidates: [
          {
            shichenBranch: 2,
            shichenBranchVi: 'Giờ Dần',
            probMicro: 815000,
            matchedEvidenceVi: ['2015: Đại Hạn Tài Bạch trùng Khôi Việt', '2019: Lưu Niên Hóa Quyền tại Quan Lộc'],
          },
          {
            shichenBranch: 6,
            shichenBranchVi: 'Giờ Ngọ',
            probMicro: 120000,
            matchedEvidenceVi: ['2019: Tiểu Hạn có Thiên Mã'],
          },
        ],
        tieBreakerQuestions: [],
      }),
    } as Response);

    const props = { ...propsFor(0), birthDate: '1997-05-12', gender: 'male' as const };
    render(<Step2Rectification {...props} />);

    fireEvent.click(screen.getByTestId('rect-mode-tab-narrative'));
    expect(screen.getByTestId('narrative-rectification-panel')).toBeTruthy();

    fireEvent.click(screen.getByTestId('narrative-chip-career'));
    const textarea = screen.getByTestId('narrative-textarea') as HTMLTextAreaElement;
    expect(textarea.value).toContain('2015 đỗ đại học');

    fireEvent.click(screen.getByTestId('narrative-submit-btn'));

    expect(await screen.findByTestId('narrative-high-confidence-banner')).toBeTruthy();
    expect(screen.getByTestId('narrative-candidate-2').textContent).toContain('81.5%');
    expect(screen.getByTestId('narrative-candidate-2').textContent).toContain('2015: Đại Hạn Tài Bạch');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/rectification/narrative',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          birthDate: '1997-05-12',
          gender: 'male',
          narrativeText: textarea.value,
          answeredQuestions: [],
        }),
      }),
    );

    fireEvent.click(screen.getByTestId('narrative-lock-btn'));
    expect(props.onManualLockBranch).toHaveBeenCalledWith(2, 'estimated');
  });

  it('handles NEEDS_TIE_BREAKER by rendering inline questions and refining posterior on answer', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          confidenceStatus: 'NEEDS_TIE_BREAKER',
          topShichen: 2,
          topShichenVi: 'Giờ Dần',
          candidates: [
            { shichenBranch: 2, shichenBranchVi: 'Giờ Dần', probMicro: 480000, matchedEvidenceVi: ['2020: Lưu Niên biến động'] },
            { shichenBranch: 6, shichenBranchVi: 'Giờ Ngọ', probMicro: 420000, matchedEvidenceVi: ['2020: Tiểu Hạn xung chiếu'] },
          ],
          tieBreakerQuestions: [
            {
              questionId: 'Q-TB-1',
              question: {
                id: 'Q-TB-1',
                promptVi: 'Khi đối diện khủng hoảng lớn, bạn thường phản ứng thế nào?',
                options: [
                  { id: 'opt-a', labelVi: 'Thu mình suy tính kỹ rồi mới hành động' },
                  { id: 'opt-b', labelVi: 'Tìm người thân hoặc đối tác để bàn bạc ngay' },
                ],
              },
            },
          ],
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          confidenceStatus: 'HIGH_CONFIDENCE',
          topShichen: 6,
          topShichenVi: 'Giờ Ngọ',
          candidates: [
            { shichenBranch: 6, shichenBranchVi: 'Giờ Ngọ', probMicro: 840000, matchedEvidenceVi: ['2020: Tiểu Hạn xung chiếu'] },
            { shichenBranch: 2, shichenBranchVi: 'Giờ Dần', probMicro: 110000, matchedEvidenceVi: ['2020: Lưu Niên biến động'] },
          ],
          tieBreakerQuestions: [],
        }),
      } as Response);

    const props = { ...propsFor(0), birthDate: '1992-08-20', gender: 'female' as const };
    render(<Step2Rectification {...props} />);

    fireEvent.click(screen.getByTestId('rect-mode-tab-narrative'));
    fireEvent.change(screen.getByTestId('narrative-textarea'), {
      target: { value: '2020 chuyển chỗ ở và đổi công việc.' },
    });
    fireEvent.click(screen.getByTestId('narrative-submit-btn'));

    expect(await screen.findByTestId('narrative-tie-breaker-notice')).toBeTruthy();
    expect(screen.getByTestId('tie-breaker-q-Q-TB-1')).toBeTruthy();

    fireEvent.click(screen.getByTestId('tie-breaker-opt-Q-TB-1-opt-b'));

    expect(await screen.findByTestId('narrative-high-confidence-banner')).toBeTruthy();
    expect(screen.getByTestId('narrative-candidate-6').textContent).toContain('84.0%');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[1]).toEqual(
      expect.objectContaining({
        body: JSON.stringify({
          birthDate: '1992-08-20',
          gender: 'female',
          narrativeText: '2020 chuyển chỗ ở và đổi công việc.',
          answeredQuestions: [{ questionId: 'Q-TB-1', answer: 'opt-b' }],
        }),
      }),
    );

    fireEvent.click(screen.getByTestId('narrative-lock-btn'));
    expect(props.onManualLockBranch).toHaveBeenCalledWith(6, 'estimated');
  });

  it('extracts milestones into EventReviewList, lets user edit/delete, and submits confirmed events[]', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          extractor: 'magpie',
          events: [
            {
              year: 2019,
              domain: 'Travel',
              polarity: 'TurningPoint',
              weight: 1.3,
              summary_vi: 'Năm 25 tuổi sang Nhật du học',
              quote: 'Năm 25 tuổi sang Nhật du học',
              implicit: true,
              needsYearConfirm: true,
            },
            {
              year: 2022,
              domain: 'Marriage',
              polarity: 'Positive',
              weight: 1.8,
              summary_vi: '2022 kết hôn',
              quote: '2022 kết hôn',
              implicit: false,
            },
          ],
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          confidenceStatus: 'HIGH_CONFIDENCE',
          topShichen: 4,
          topShichenVi: 'Giờ Thìn',
          candidates: [
            { shichenBranch: 4, shichenBranchVi: 'Giờ Thìn', probMicro: 810000, matchedEvidenceVi: ['2020: Lưu Niên di chuyển'] },
          ],
          tieBreakerQuestions: [],
        }),
      } as Response);

    const props = { ...propsFor(0), birthDate: '1994-05-10', gender: 'male' as const };
    render(<Step2Rectification {...props} />);

    fireEvent.click(screen.getByTestId('rect-mode-tab-narrative'));
    fireEvent.change(screen.getByTestId('narrative-textarea'), {
      target: { value: 'Năm 25 tuổi sang Nhật du học, 2022 kết hôn.' },
    });
    fireEvent.click(screen.getByTestId('narrative-extract-btn'));

    expect(await screen.findByTestId('event-review-list')).toBeTruthy();
    expect(screen.getByTestId('extractor-mode-badge').textContent).toBe('AI Local (Magpie)');
    expect(screen.getByTestId('review-implicit-warn-0')).toBeTruthy();

    // User adjusts birth-age year 2019 -> 2020 and removes second event
    fireEvent.change(screen.getByTestId('review-year-0'), { target: { value: '2020' } });
    fireEvent.click(screen.getByTestId('review-remove-1'));

    fireEvent.click(screen.getByTestId('narrative-submit-btn'));
    expect(await screen.findByTestId('narrative-high-confidence-banner')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const secondCallBody = JSON.parse(
      (fetchMock.mock.calls[1]?.[1] as { body: string }).body,
    ) as { events: Array<{ year: number }> };
    expect(secondCallBody.events).toHaveLength(1);
    expect(secondCallBody.events[0]?.year).toBe(2020);
  });

  it('looks up public figure milestones with source links and keeps ranking-only notice (no lock CTA)', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          extractor: 'wikidata',
          figure: {
            qid: 'Q22686',
            label: 'Donald Trump',
            birthDate: '1946-06-14',
          },
          events: [
            {
              year: 2017,
              domain: 'Career',
              polarity: 'Positive',
              weight: 1.6,
              summary_vi: '2017 nhậm chức (Wikidata P39)',
              quote: '2017 nhậm chức (Wikidata P39)',
              sourceUrl: 'https://www.wikidata.org/wiki/Q22686',
              sourceLabel: 'Wikidata',
            },
          ],
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          confidenceStatus: 'HIGH_CONFIDENCE',
          topShichen: 5,
          topShichenVi: 'Giờ Tỵ',
          candidates: [
            { shichenBranch: 5, shichenBranchVi: 'Giờ Tỵ', probMicro: 790000, matchedEvidenceVi: ['2017: Đại Hạn Quan Lộc'] },
          ],
          tieBreakerQuestions: [],
        }),
      } as Response);

    const props = { ...propsFor(0), birthDate: '1946-06-14', gender: 'male' as const };
    render(<Step2Rectification {...props} />);

    fireEvent.click(screen.getByTestId('rect-mode-tab-narrative'));
    fireEvent.change(screen.getByTestId('figure-name-input'), {
      target: { value: 'Donald Trump' },
    });
    fireEvent.click(screen.getByTestId('figure-lookup-btn'));

    expect(await screen.findByTestId('review-source-0')).toBeTruthy();
    expect(screen.getByTestId('review-source-0').getAttribute('href')).toBe(
      'https://www.wikidata.org/wiki/Q22686',
    );

    fireEvent.click(screen.getByTestId('narrative-submit-btn'));
    expect(await screen.findByTestId('narrative-public-figure-notice')).toBeTruthy();
    expect(screen.queryByTestId('narrative-lock-btn')).toBeNull();
  });
});
