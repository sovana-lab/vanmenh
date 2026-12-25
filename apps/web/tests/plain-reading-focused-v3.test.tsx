/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { ChapterAiEnhancementPanel } from '../src/components/plain-reading/ChapterAiEnhancementPanel';
import { openFloatingAiChat } from '../src/components/expert/floatingChatBus';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

vi.mock('../src/components/expert/floatingChatBus', async () => {
  const actual = await vi.importActual<typeof import('../src/components/expert/floatingChatBus')>(
    '../src/components/expert/floatingChatBus',
  );
  return { ...actual, openFloatingAiChat: vi.fn(actual.openFloatingAiChat) };
});

vi.mock('../src/lib/aiChartEvidence', async () => {
  const actual = await vi.importActual<typeof import('../src/lib/aiChartEvidence')>(
    '../src/lib/aiChartEvidence',
  );
  return {
    ...actual,
    streamChapterDeepReading: vi.fn(),
  };
});

const profile: BirthProfileState = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: true,
  hourCertaintyMode: 'EXACT_TIME',
  year: 1968,
  month: 5,
  day: 15,
  hour: 1,
  minute: 15,
};

function baseProps() {
  const bundle = createMockBundle('saigon-1968');
  const doc = bundle.readingDocument!;
  bundle.readingDocument = {
    ...doc,
    hero: {
      ...doc.hero,
      verdictHeadlineVi: 'Một nhịp **bền chắc** để tự chủ.',
      quickFacts: [
        { labelVi: 'Nền cốt', valueVi: 'Rõ trục' },
        { labelVi: 'Thời vận', valueVi: 'Đang bù đắp' },
      ],
    },
    chapters: doc.chapters.map((chapter, index) => ({
      ...chapter,
      themeTitleVi: `Chủ đề ${index + 1}`,
      storyLeadVi: `Lời dẫn **sống động** cho chương ${index + 1}.`,
      followUpQuestionsVi: [
        `Câu hỏi chương ${index + 1}?`,
        `Điểm cần soi thêm ở chương ${index + 1}?`,
      ],
      sections: [
        {
          id: 'deep',
          kind: 'core',
          headingVi: 'Lý giải chi tiết',
          bodyVi: 'Nội dung học thuật **rõ ràng**.',
        },
      ],
    })),
  };
  return {
    profile,
    bundle,
    isInvariantBundle: false,
    feedbackChartContext: null,
    onOpenBoard: vi.fn(),
    onOpenBaziLiuyao: vi.fn(),
    onOpenRectification: vi.fn(),
  };
}

function makeReport(): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 34,
    headline: {
      archetypeTitleVi: 'Tử Vi tại Dần',
      oneMinuteVerdictVi: 'Bản mệnh ổn định.',
      cucMenhPlainVi: 'Thổ Ngũ Cục nâng đỡ.',
      activeDaiHanSummaryVi: 'Đại hạn ổn định.',
      tuHuyetAlert: {
        palaceName: 'Quan Lộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 72,
        riskPercent: 20,
        headlineVi: 'Giữ nhịp đều',
        plainReasonVi: 'Tránh vội vàng.',
        remedyVi: 'Ưu tiên từng việc.',
        sourceVi: 'Nam Phái',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [],
    monthlyWave: [],
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: { topics: [], suggestedQuestions: [] },
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Focused Chapter Reader v3', () => {
  it('shows one chapter by default, switches tabs and footer, and continuous mode shows all six', () => {
    render(<PlainReadingView {...baseProps()} />);
    expect(screen.getAllByTestId(/^continuous-chapter-/)).toHaveLength(1);
    expect(screen.getByTestId('continuous-chapter-ban-than')).toBeTruthy();

    fireEvent.click(screen.getByTestId('chapter-jump-nghe'));
    expect(screen.getByTestId('continuous-chapter-nghe')).toBeTruthy();
    expect(screen.queryByTestId('continuous-chapter-ban-than')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Chương tiếp →' }));
    expect(screen.getByTestId('continuous-chapter-tai-dien')).toBeTruthy();

    fireEvent.click(within(screen.getByTestId('reading-view-mode-toggle')).getByText('Cuộn liền mạch'));
    expect(screen.getAllByTestId(/^continuous-chapter-/)).toHaveLength(6);
  });

  it('toggles Dễ hiểu and Chuyên sâu and keeps safe bold rendering', () => {
    render(<PlainReadingView {...baseProps()} />);
    expect(screen.getByText('Dễ hiểu').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Xem lý giải chi tiết theo từng cung & Bát Tự')).toBeTruthy();
    expect(document.querySelector('[data-testid="continuous-chapter-ban-than"]')?.textContent).not.toContain('**');
    expect(document.querySelector('[data-testid="continuous-chapter-ban-than"] strong')).toBeTruthy();

    fireEvent.click(screen.getByText('Chuyên sâu'));
    expect(screen.getByText('Chuyên sâu').getAttribute('aria-pressed')).toBe('true');
  });

  it('auto-sends follow-up chips with the chapter QA topic', () => {
    render(<PlainReadingView {...baseProps()} />);
    const chip = within(screen.getByTestId('chapter-follow-ups-ban-than')).getAllByRole('button')[0]!;
    fireEvent.click(chip);
    expect(openFloatingAiChat).toHaveBeenCalledWith(
      expect.objectContaining({
        autoSend: true,
        prefillQuestion: 'Câu hỏi chương 1?',
        topicId: 'cong-danh',
        chapterTitleVi: 'Chủ đề 1',
      }),
    );
  });

  it('renders DateReading 3 pillar cards and rectification CTA', () => {
    const props = baseProps();
    props.profile = { ...props.profile, hasBirthTime: false, hourCertaintyMode: 'UNKNOWN' };
    props.bundle.effectiveShichenBranch = null;
    render(<PlainReadingView {...props} />);
    expect(screen.getByTestId('plain-three-pillars')).toBeTruthy();
    expect(screen.getByText('Đối chiếu giờ sinh')).toBeTruthy();
  });

  it('streams AI and renders safe bold while preserving the sole panel', async () => {
    const aiModule = await import('../src/lib/aiChartEvidence');
    vi.mocked(aiModule.streamChapterDeepReading).mockResolvedValue({
      ok: true,
      replyMarkdown: 'Luận giải **đầu tiên**.',
    });
    const props = baseProps();
    render(
      <ChapterAiEnhancementPanel
        topic="ban-than"
        chapterId="ban-than"
        readingMode="plain"
        bundle={props.bundle}
        report={makeReport()}
        chapterLabelVi="Bản thân"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Phân tích sâu hơn bằng AI' }));
    expect(await screen.findByText('đầu tiên')).toBeTruthy();
    expect(document.querySelector('.vm-ai-enhance-panel strong')?.textContent).toBe('đầu tiên');
  });
});
