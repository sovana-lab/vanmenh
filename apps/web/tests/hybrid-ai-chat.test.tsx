import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { DEMO_PRESETS } from '../src/lib/urlState';
import type { WebExpertQaAnswer, WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

function makeReport(): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 35,
    headline: {
      archetypeTitleVi: 'Tử Phủ Vũ Tướng · Vững nền tảng',
      oneMinuteVerdictVi: 'Cung Mệnh vững, hậu vận sáng dần sau tuổi 30.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 32–41 tuổi tại cung Quan Lộc.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 48,
        riskPercent: 52,
        headlineVi: 'Lưu tâm Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Tránh bảo lãnh tài chính.',
        remedyVi: 'Giữ minh bạch giấy tờ.',
        sourceVi: 'Tử Vi Đẩu Số Tân Biên',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [],
    monthlyWave: [],
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Hợi',
          hintVi: 'Cung Quan Lộc (Hợi) đang mở nhịp phát triển.',
          defaultQuestionVi: 'Năm 2026 sự nghiệp của tôi có nên chuyển việc không?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Năm 2026 nên chuyển việc hay củng cố vị thế?',
          questionVi: 'Năm 2026 sự nghiệp của tôi có nên chuyển việc không?',
        },
      ],
    },
  };
}

function makeQaAnswer(code: string, questionEchoVi: string): WebExpertQaAnswer {
  return {
    code,
    mode: 'FULL',
    topicId: 'cong-danh',
    topicLabelVi: 'Công danh',
    hanSeal: '官',
    focusYear: 2026,
    stepsTraceVi: ['Soi Cung Quan Lộc (Hợi)', 'Đối chiếu Đại Hạn 32–41'],
    questionEchoVi,
    verdictVi: 'Cung Quan Lộc (Hợi) có nền tảng vững để củng cố vị thế trong năm 2026.',
    starAnalysisVi: 'Chính tinh Thiên Phủ miếu địa tạo nội lực bền.',
    timingAnalysisVi: 'Đại hạn 32–41 tuổi thuận mở rộng từng bước.',
    cautionAndAdviceVi: 'Nên chuẩn bị quỹ dự phòng trước khi đổi môi trường.',
    disclaimerVi: 'Nội dung tham khảo theo dữ kiện lá số tất định.',
    evidence: {
      focusPalaces: [
        {
          palaceName: 'Quan Lộc',
          branchVi: 'Hợi',
          branchIndex: 11,
          relationVi: 'Bản cung',
          keyStars: ['Thiên Phủ (Miếu)', 'Tả Phù'],
          tuanTriet: [],
          sihuaTags: [],
        },
      ],
      classicalCitations: [
        {
          kind: 'classical_axiom',
          sourceVi: 'Tử Vi Đẩu Số Tân Biên',
          quoteVi: 'Thiên Phủ miếu địa chủ giữ bền và quản trị tốt.',
        },
      ],
    },
  };
}

describe('ExpertQaTab — Hybrid AI Chat (Multi-Turn CF Worker + Deterministic Fallback)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('runs multi-turn AI chat grounded in deterministic evidence, passes prior history on turn 2, sanitizes /100, and resets cleanly', async () => {
    const chatPayloads: Array<{ messages: Array<{ role: string; content: string }>; deterministicContext?: string }> = [];
    let askCall = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        askCall += 1;
        const reqBody = JSON.parse(String(init?.body ?? '{}')) as { questionText?: string };
        return new Response(
          JSON.stringify({
            answer: makeQaAnswer(`QA-00${askCall}`, reqBody.questionText ?? ''),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          messages: Array<{ role: string; content: string }>;
          deterministicContext?: string;
        };
        chatPayloads.push(body);
        const turnNum = chatPayloads.length;
        return new Response(
          JSON.stringify({
            ok: true,
            replyMarkdown:
              turnNum === 1
                ? 'Cung Quan Lộc (Hợi) có Thiên Phủ miếu đạt 82/100 rất vững.\n- Nên củng cố chuyên môn cốt lõi.'
                : 'Tiếp nối mạch trên, quý 3 năm 2026 là nhịp thích hợp để đàm phán tăng trách nhiệm.',
            model: '@cf/qwen/qwen3-30b-a3b-fp8',
            turnsUsed: turnNum,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    });

    render(
      <ExpertQaTab
        profile={DEMO_PRESETS[0]!.profile}
        bundle={createMockBundle()}
        report={makeReport()}
        onInspectPalace={vi.fn()}
      />,
    );

    const textarea = screen.getByLabelText('Câu hỏi của bạn');
    fireEvent.change(textarea, { target: { value: 'Năm 2026 tôi có nên chuyển việc không?' } });
    fireEvent.click(screen.getByRole('button', { name: /Xem luận giải/i }));

    const aiReply1 = await screen.findByTestId('expert-qa-ai-reply');
    expect(aiReply1.textContent).toContain('Thiên Phủ miếu');
    expect(aiReply1.textContent).not.toContain('/100');
    expect(screen.getByTestId('expert-qa-answer-mode-badge').textContent).toContain('AI Thầy Số');
    expect(chatPayloads).toHaveLength(1);
    expect(chatPayloads[0]?.deterministicContext).toContain('Cung Quan Lộc');

    // Turn 2: follow-up question carries Turn 1 context
    fireEvent.change(textarea, { target: { value: 'Vậy quý nào trong năm hợp đàm phán lương?' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    await waitFor(() => {
      expect(chatPayloads).toHaveLength(2);
    });
    expect(chatPayloads[1]?.messages).toHaveLength(3);
    expect(chatPayloads[1]?.messages[0]?.role).toBe('user');
    expect(chatPayloads[1]?.messages[1]?.role).toBe('assistant');
    expect(chatPayloads[1]?.messages[2]?.content).toContain('quý nào');

    const thread = await screen.findByTestId('expert-qa-chat-thread');
    expect(thread.textContent).toContain('Năm 2026 tôi có nên chuyển việc không?');

    // Reset conversation clears chat thread and active answer
    fireEvent.click(screen.getByTestId('qa-reset-chat-btn'));
    expect(screen.queryByTestId('expert-qa-chat-thread')).toBeNull();
    expect(screen.queryByTestId('expert-qa-deterministic-answer')).toBeNull();
  });

  it('seamlessly falls back to deterministic answer when CF Worker /ai/chat returns 503', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        return new Response(
          JSON.stringify({
            answer: makeQaAnswer('QA-FALLBACK', 'Năm nay tài chính có ổn không?'),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        return new Response(JSON.stringify({ ok: false, error: 'busy' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    });

    render(
      <ExpertQaTab
        profile={DEMO_PRESETS[0]!.profile}
        bundle={createMockBundle()}
        report={makeReport()}
        onInspectPalace={vi.fn()}
      />,
    );

    const textarea = screen.getByLabelText('Câu hỏi của bạn');
    fireEvent.change(textarea, { target: { value: 'Năm nay tài chính có ổn không?' } });
    fireEvent.click(screen.getByRole('button', { name: /Xem luận giải/i }));

    const card = await screen.findByTestId('expert-qa-deterministic-answer');
    expect(card.textContent).toContain('Cung Quan Lộc (Hợi) có nền tảng vững');
    await waitFor(() => {
      expect(screen.getByTestId('expert-qa-answer-mode-badge').textContent).toContain(
        'Đối chiếu lá số tất định',
      );
    });
    expect(screen.queryByTestId('expert-qa-ai-reply')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
