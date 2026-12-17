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
});
