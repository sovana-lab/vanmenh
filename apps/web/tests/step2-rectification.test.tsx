import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Step2Rectification, type ExtendedRectificationViewModel } from '../src/components/Step2Rectification';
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

describe('Step2Rectification Contract, Anti-Barnum Comparison & 12-Hour Accordion', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders server-shaped optionA/optionB headToHeadChallenge without crashing and keeps direct comparison collapsed (Anti-Barnum) until opted in', () => {
    const rectification = buildMockRectification(true);

    render(
      <Step2Rectification
        rectification={rectification}
        userAge={28}
        birthInputBranch={6}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onSelectAndOpenBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedStep3={vi.fn()}
      />,
    );

    // Blind A vs B cards render optionA/optionB strengthsVi, shadowWeaknessesVi, lifeContextVi cleanly
    expect(screen.getByTestId('head-to-head-card-A')).toBeTruthy();
    expect(screen.getByTestId('head-to-head-card-B')).toBeTruthy();
    expect(screen.getByText(/Tư duy mạch lạc, giỏi lập kế hoạch dài hạn/)).toBeTruthy();
    expect(screen.getByText(/Quyết đoán, dám xông pha mở đường mới/)).toBeTruthy();
    expect(screen.getByText(/Dễ suy nghĩ quá nhiều trước quyết định lớn/)).toBeTruthy();

    // Anti-Barnum default: direct comparison grid is collapsed while blind A/B challenge is pending
    expect(screen.queryByTestId('top-candidates-comparison-grid')).toBeNull();
    const revealBtn = screen.getByTestId('toggle-direct-comparison-btn');
    expect(revealBtn.textContent).toContain('Mở so sánh trực diện các khung giờ');

    // Manual reveal toggle opens Top-3 comparison grid (since 3rd candidate probPct 10.5% >= 8%)
    fireEvent.click(revealBtn);
    expect(screen.getByTestId('top-candidates-comparison-grid')).toBeTruthy();
    expect(screen.getByTestId('top-candidate-card-2')).toBeTruthy();
    expect(screen.getByTestId('top-candidate-card-6')).toBeTruthy();
    expect(screen.getByTestId('top-candidate-card-9')).toBeTruthy();
  });

  it('auto-reveals Top-2/Top-3 comparison after choosing A/B/UNSURE, expands 12-hour accordion (Tý → Hợi), and triggers onSelectAndOpenBranch', () => {
    const rectification = buildMockRectification(true);
    const onH2h = vi.fn();
    const onSelectAndOpen = vi.fn();

    render(
      <Step2Rectification
        rectification={rectification}
        userAge={28}
        birthInputBranch={6}
        onHeadToHeadChoice={onH2h}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onSelectAndOpenBranch={onSelectAndOpen}
        onResetRectification={vi.fn()}
        onProceedStep3={vi.fn()}
      />,
    );

    // Collapsed initially
    expect(screen.queryByTestId('top-candidates-comparison-grid')).toBeNull();

    // Click "Chưa rõ" (UNSURE) -> calls onHeadToHeadChoice('UNSURE', id) and auto-expands comparison
    fireEvent.click(screen.getByTestId('head-to-head-choose-UNSURE'));
    expect(onH2h).toHaveBeenCalledWith('UNSURE', 'h2h-2-vs-6');
    expect(screen.getByTestId('top-candidates-comparison-grid')).toBeTruthy();

    // 12-hour accordion starts collapsed, then renders all 12 branches Tý (0) -> Hợi (11) when expanded
    expect(screen.queryByTestId('all-12-hours-accordion-body')).toBeNull();
    fireEvent.click(screen.getByTestId('toggle-12-hour-table-btn'));
    const accordionBody = screen.getByTestId('all-12-hours-accordion-body');
    expect(accordionBody).toBeTruthy();
    expect(accordionBody.textContent).not.toMatch(/Giờ\s+Giờ/i);
    for (let i = 0; i < 12; i += 1) {
      expect(screen.getByTestId(`twelve-hour-row-${i}`)).toBeTruthy();
    }

    // Clicking "Mở lá số giờ này" on Top #1 card triggers onSelectAndOpenBranch(2)
    fireEvent.click(screen.getByTestId('open-candidate-chart-2'));
    expect(onSelectAndOpen).toHaveBeenCalledWith(2);
  });
});
