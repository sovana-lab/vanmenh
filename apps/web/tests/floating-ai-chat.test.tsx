/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { FloatingAiChatWidget } from '../src/components/expert/FloatingAiChatWidget';
import {
  clearPendingFloatingAiChatDetail,
  openFloatingAiChat,
} from '../src/components/expert/floatingChatBus';
import {
  buildCompactChartSummary,
  extractTargetYearFromQuestion,
  streamWorkerAiChat,
  stripResidualThinkBlocks,
} from '../src/lib/aiChartEvidence';
import { sanitizeLegacyTuViScoreText } from '../src/lib/classicalPulseLabels';
import { DEMO_PROFILE_ID, getInitialEastState } from '../src/east/eastInitialState';
import { applyRouteHead } from '../src/lib/routeHead';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebExpertQaAnswer, WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

function makeSyntheticProfile(targetYear = 2026): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'synthetic-floating-chat-1992',
    fullName: 'Minh An',
    gender: 'male',
    year: 1992,
    month: 5,
    day: 14,
    hour: 9,
    minute: 30,
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    targetYear,
    hasBirthDate: true,
    hasBirthTime: true,
  };
}

function makeReport(targetYear = 2026): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge: targetYear - 1992 + 1,
    headline: {
      archetypeTitleVi: 'Tử Phủ Vũ Tướng · Vững nền tảng',
      oneMinuteVerdictVi: 'Cung Mệnh sáng, nền tảng vững cho đường dài.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 32–41 tuổi tại cung Quan Lộc.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 48,
        riskPercent: 52,
        headlineVi: 'Lưu tâm Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Tránh bảo lãnh tài chính thiếu hợp đồng.',
        remedyVi: 'Giữ thỏa thuận minh bạch bằng văn bản.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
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
          hintVi: 'Cung Quan Lộc (Hợi) có Thiên Phủ miếu địa.',
          defaultQuestionVi: 'Năm 2026 sự nghiệp của tôi có nên chuyển việc không?',
        },
        {
          id: 'tien-bac',
          labelVi: 'Tiền bạc',
          hanSeal: '財',
          focusPalaceName: 'Tài Bạch',
          focusBranchVi: 'Mùi',
          hintVi: 'Cung Tài Bạch (Mùi) thiên về tích lũy bền.',
          defaultQuestionVi: 'Dòng tiền năm nay cần lưu ý gì?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Sự nghiệp năm nay nên tiến hay giữ ổn định?',
          questionVi: 'Năm 2026 sự nghiệp của tôi có nên chuyển việc không?',
        },
        {
          topicId: 'tien-bac',
          labelVi: 'Cách quản trị dòng tiền an toàn',
          questionVi: 'Tài chính năm 2026 nên giữ chắc hay đầu tư mở rộng?',
        },
      ],
    },
  };
}

function makeQaAnswer(code: string, questionEchoVi: string, focusYear = 2026): WebExpertQaAnswer {
  return {
    code,
    mode: 'FULL',
    topicId: 'cong-danh',
    topicLabelVi: 'Công danh',
    hanSeal: '官',
    focusYear,
    stepsTraceVi: ['Soi Cung Quan Lộc (Hợi)', `Đối chiếu Lưu Niên ${focusYear}`],
    questionEchoVi,
    verdictVi: `Năm ${focusYear}, Cung Quan Lộc (Hợi) giữ thế ổn định để tích lũy chiều sâu.`,
    starAnalysisVi: 'Chính tinh Thiên Phủ miếu địa hỗ trợ năng lực điều phối.',
    timingAnalysisVi: `Lưu Niên ${focusYear} thuận mở rộng từng bước ở nửa cuối năm.`,
    cautionAndAdviceVi: 'Nên chuẩn bị kỹ quỹ dự phòng trước khi đổi môi trường.',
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
          quoteVi: 'Thiên Phủ miếu địa chủ giữ bền và quản trị chắc tay.',
        },
      ],
    },
  };
}

function makeSseResponse(chunks: readonly string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

describe('FloatingAiChatWidget — ChatGPT-Style Floating AI Agent', () => {
  afterEach(() => {
    cleanup();
    clearPendingFloatingAiChatDetail();
    vi.restoreAllMocks();
  });

  it('extractTargetYearFromQuestion parses explicit years, ignores birth years, handles relative Vietnamese phrases, and clamps [1900, 2100]', () => {
    expect(extractTargetYearFromQuestion('Năm 2027 công việc ra sao?', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('2028 có thuận mua nhà không?', 2026)).toBe(2028);
    expect(extractTargetYearFromQuestion('Tôi sinh năm 1992, năm 2027 vận hạn thế nào?', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('Năm sau tôi có nên chuyển việc không?', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('Năm tới tài chính thế nào?', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('Năm ngoái có biến động gì?', 2026)).toBe(2025);
    expect(extractTargetYearFromQuestion('Năm trước sao công việc chậm lại?', 2026)).toBe(2025);
    expect(extractTargetYearFromQuestion('Cung Quan Lộc của tôi có điểm gì mạnh?', 2026)).toBe(2026);
    expect(extractTargetYearFromQuestion('Năm sau thế nào?', 2100)).toBe(2100);
    expect(extractTargetYearFromQuestion('Năm ngoái thế nào?', 1900)).toBe(1900);
  });

  it('source guard: contains 0 Sparkles, 0 ✨, 0 dangerouslySetInnerHTML, and 0 backdrop-filter', () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    for (const rel of [
      '../src/components/expert/FloatingAiChatWidget.tsx',
      '../src/components/expert/floatingChatBus.ts',
      '../src/components/expert/ExpertQaTab.tsx',
    ]) {
      const src = fs.readFileSync(path.resolve(testDir, rel), 'utf8');
      expect(src, `${rel} must not contain Sparkles`).not.toMatch(/\bSparkles\b/);
      expect(src, `${rel} must not contain sparkle emoji`).not.toContain('✨');
      expect(src, `${rel} must not use dangerouslySetInnerHTML`).not.toContain('dangerouslySetInnerHTML');
      expect(src, `${rel} must not use backdrop-filter`).not.toMatch(/backdrop-blur|backdrop-filter/i);
    }
  });

  it('opens from FAB, toggles desktop expand/shrink, closes via Escape, and streams SSE reply with targetYear=2027 + collapsed evidence jump', async () => {
    const onInspectPalace = vi.fn();
    const askBodies: Array<{ birthInput?: { targetYear?: number }; questionText?: string }> = [];
    const chatBodies: Array<Record<string, unknown>> = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          birthInput?: { targetYear?: number };
          questionText?: string;
        };
        askBodies.push(body);
        return new Response(
          JSON.stringify({
            answer: makeQaAnswer('QA-2027', body.questionText ?? '', body.birthInput?.targetYear ?? 2026),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        chatBodies.push(body);
        return makeSseResponse([
          'event: status\ndata: {"stage":"reasoning"}\n\n',
          'event: delta\ndata: {"delta":"<think>suy luận nội bộ</think>Năm 2027, **Cung Quan Lộc (Hợi)** đạt 84/100 rất sáng."}\n\n',
          'event: delta\ndata: {"delta":"\\n- Nên chủ động mở rộng chuyên môn vào quý 3."}\n\n',
          'event: done\ndata: {"model":"@cf/qwen/qwen3-30b-a3b-fp8","turnsUsed":1,"guarded":false}\n\n',
        ]);
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    });

    const { container } = render(
      <FloatingAiChatWidget
        profile={makeSyntheticProfile(2026)}
        bundle={createMockBundle()}
        report={makeReport(2026)}
        onInspectPalace={onInspectPalace}
      />,
    );

    const fab = screen.getByTestId('floating-ai-chat-fab');
    expect(fab.className).toContain('bottom-[76px]');
    expect(fab.className).toContain('sm:bottom-6');
    expect(screen.queryByTestId('floating-ai-chat-panel')).toBeNull();

    // Open panel
    fireEvent.click(fab);
    const panel = screen.getByTestId('floating-ai-chat-panel');
    expect(panel.getAttribute('data-expanded')).toBe('false');
    expect(panel.className).toContain('sm:w-[400px]');
    expect(screen.queryByTestId('floating-ai-chat-fab')).toBeNull();
    expect(container.querySelector('.lucide-sparkles')).toBeNull();

    // Expand to side drawer (520px) and collapse back
    fireEvent.click(screen.getByTestId('floating-chat-expand-btn'));
    expect(panel.getAttribute('data-expanded')).toBe('true');
    expect(panel.className).toContain('sm:w-[520px]');
    fireEvent.click(screen.getByTestId('floating-chat-expand-btn'));
    expect(panel.getAttribute('data-expanded')).toBe('false');

    // Ask a question referencing year 2027
    const input = screen.getByTestId('floating-chat-input');
    fireEvent.change(input, { target: { value: 'Năm 2027 công việc của tôi có thuận lợi không?' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: false });

    const reply = await screen.findByTestId('floating-chat-ai-reply');
    await waitFor(() => {
      expect(reply.textContent).toContain('Cung Quan Lộc (Hợi)');
      expect(reply.textContent).toContain('mở rộng chuyên môn vào quý 3');
    });

    // Target year 2027 routed to /api/expert/ask
    expect(askBodies).toHaveLength(1);
    expect(askBodies[0]?.birthInput?.targetYear).toBe(2027);

    // Zero <think>, zero /100, and zero PII sent to CF Worker
    expect(reply.textContent).not.toContain('suy luận nội bộ');
    expect(reply.textContent).not.toContain('/100');
    expect(chatBodies).toHaveLength(1);
    expect(chatBodies[0]?.stream).toBe(true);
    const rawChatPayload = JSON.stringify(chatBodies[0]);
    expect(rawChatPayload).not.toContain('Minh An');
    expect(rawChatPayload).not.toContain('1992-05-14');
    expect(rawChatPayload).not.toContain('09:30');
    expect(rawChatPayload).not.toContain('Hà Nội');

    // Collapsed evidence disclosure (closed by default) + Soi Cung jump + CitationAccordion
    const evidenceDetails = screen.getByTestId('floating-chat-evidence') as HTMLDetailsElement;
    expect(evidenceDetails.open).toBe(false);
    expect(evidenceDetails.textContent).toContain('Căn cứ lá số (1 cung · 1 nguồn)');

    evidenceDetails.open = true;
    const inspectBtn = screen.getByTestId('floating-chat-inspect-palace-11');
    fireEvent.click(inspectBtn);
    expect(onInspectPalace).toHaveBeenCalledWith(11);
    expect(evidenceDetails.textContent).toContain('Tử Vi Đẩu Số Tân Biên');

    // Escape closes cleanly via useDialogA11y
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('floating-ai-chat-panel')).toBeNull();
    });
    expect(screen.getByTestId('floating-ai-chat-fab')).toBeTruthy();
  });

  it('supports starter chip, multi-turn history, New Chat reset, and chartSha256 reset cleanly', async () => {
    const chatPayloads: Array<{ messages: Array<{ role: string; content: string }> }> = [];
    let turnCount = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { questionText?: string };
        return new Response(
          JSON.stringify({ answer: makeQaAnswer(`QA-T${turnCount + 1}`, body.questionText ?? '') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        turnCount += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          messages: Array<{ role: string; content: string }>;
        };
        chatPayloads.push(body);
        return makeSseResponse([
          `event: delta\ndata: {"delta":"Phản hồi lượt ${turnCount}: Cung Quan Lộc giữ thế vững."}\n\n`,
          `event: done\ndata: {"model":"test","turnsUsed":${turnCount}}\n\n`,
        ]);
      }
      return new Response(null, { status: 404 });
    });

    const bundleA = createMockBundle('hanoi-hcmc-1996');
    const bundleB = { ...bundleA, chartSha256: 'b'.repeat(64) };
    const { rerender } = render(
      <FloatingAiChatWidget
        profile={makeSyntheticProfile(2026)}
        bundle={bundleA}
        report={makeReport(2026)}
        onInspectPalace={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('floating-ai-chat-fab'));

    // Click first starter chip
    const starterContainer = screen.getByTestId('floating-chat-starter-chips');
    const starterButtons = starterContainer.querySelectorAll('button');
    expect(starterButtons.length).toBe(4);
    fireEvent.click(starterButtons[0]!);

    await waitFor(() => {
      expect(screen.getByText(/Phản hồi lượt 1/)).toBeTruthy();
    });
    expect(chatPayloads).toHaveLength(1);
    expect(chatPayloads[0]?.messages).toHaveLength(1);

    // Send turn 2 follow-up
    const input = screen.getByTestId('floating-chat-input');
    fireEvent.change(input, { target: { value: 'Vậy tháng nào nên đàm phán?' } });
    fireEvent.click(screen.getByTestId('floating-chat-send-btn'));

    await waitFor(() => {
      expect(screen.getByText(/Phản hồi lượt 2/)).toBeTruthy();
    });
    expect(chatPayloads).toHaveLength(2);
    expect(chatPayloads[1]?.messages).toHaveLength(3);
    expect(chatPayloads[1]?.messages[0]?.role).toBe('user');
    expect(chatPayloads[1]?.messages[1]?.role).toBe('assistant');
    expect(chatPayloads[1]?.messages[2]?.content).toContain('tháng nào');

    // New Chat clears turns
    fireEvent.click(screen.getByTestId('floating-chat-new-btn'));
    expect(screen.getByTestId('floating-chat-starter-chips')).toBeTruthy();

    // Ask once more then change bundle.chartSha256 -> resets turns automatically
    fireEvent.change(screen.getByTestId('floating-chat-input'), {
      target: { value: 'Tài chính cuối năm ổn không?' },
    });
    fireEvent.click(screen.getByTestId('floating-chat-send-btn'));
    await waitFor(() => {
      expect(screen.getByText(/Phản hồi lượt 3/)).toBeTruthy();
    });

    rerender(
      <FloatingAiChatWidget
        profile={makeSyntheticProfile(2026)}
        bundle={bundleB}
        report={makeReport(2026)}
        onInspectPalace={vi.fn()}
      />,
    );
    expect(screen.getByTestId('floating-chat-starter-chips')).toBeTruthy();
  });

  it('seamlessly falls back to deterministic answer on 503 with badge, and wires Copy + 1-click TTS + ExpertQaTab bus trigger', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const ttsCalls: Array<{ text: string; voice: string }> = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { questionText?: string };
        return new Response(
          JSON.stringify({ answer: makeQaAnswer('QA-503', body.questionText ?? '') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        return new Response(JSON.stringify({ ok: false, error: 'busy' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/ai/tts')) {
        ttsCalls.push(JSON.parse(String(init?.body ?? '{}')) as { text: string; voice: string });
        return new Response(JSON.stringify({ ok: false }), { status: 503 });
      }
      return new Response(null, { status: 404 });
    });

    const bundle = createMockBundle();
    const report = makeReport(2026);
    render(
      <>
        <ExpertQaTab
          profile={makeSyntheticProfile(2026)}
          bundle={bundle}
          report={report}
          onInspectPalace={vi.fn()}
        />
        <FloatingAiChatWidget
          profile={makeSyntheticProfile(2026)}
          bundle={bundle}
          report={report}
          onInspectPalace={vi.fn()}
        />
      </>,
    );

    // ExpertQaTab launcher opens FloatingAiChatWidget with prefill without auto-sending
    const qaTextarea = screen.getByLabelText('Câu hỏi của bạn');
    fireEvent.change(qaTextarea, { target: { value: 'Năm nay tài chính ổn không?' } });
    fireEvent.click(screen.getByTestId('expert-qa-open-floating-chat'));

    const chatInput = (await screen.findByTestId('floating-chat-input')) as HTMLTextAreaElement;
    expect(chatInput.value).toBe('Năm nay tài chính ổn không?');

    // Submit -> CF Worker returns 503 -> seamless deterministic fallback with badge and zero alert banner
    fireEvent.click(screen.getByTestId('floating-chat-send-btn'));
    const badge = await screen.findByTestId('floating-chat-deterministic-badge');
    expect(badge.textContent).toContain('Đối chiếu lá số tất định');
    expect(screen.getByTestId('floating-chat-ai-reply').textContent).toContain('Thiên Phủ miếu địa');
    expect(screen.queryByRole('alert')).toBeNull();

    // Copy button works cleanly
    await act(async () => {
      fireEvent.click(screen.getByTestId('floating-chat-copy-btn'));
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledTimes(1);

    // CWE-359: clicking Nghe without local voice & without opt-in must NOT leak text to /ai/tts
    fireEvent.click(screen.getByTestId('floating-chat-tts-btn'));
    expect(ttsCalls).toHaveLength(0);
    expect(screen.getByTestId('floating-chat-voice-privacy-banner')).toBeTruthy();

    // Opt in via accessible switch, then click Nghe -> attempts POST /ai/tts with nam-minh and falls back cleanly on 503
    const cloudSwitch = screen.getByTestId('floating-chat-cloud-voice-toggle');
    expect(cloudSwitch.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(cloudSwitch);
    expect(cloudSwitch.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(screen.getByTestId('floating-chat-tts-btn'));
    await waitFor(() => {
      expect(ttsCalls).toHaveLength(1);
    });
    expect(ttsCalls[0]?.voice).toBe('nam-minh');

    // Direct bus helper also opens/prefills cleanly
    fireEvent.click(screen.getByTestId('floating-chat-close-btn'));
    act(() => {
      openFloatingAiChat({ prefillQuestion: 'Hỏi thêm về năm 2027' });
    });
    expect(((await screen.findByTestId('floating-chat-input')) as HTMLTextAreaElement).value).toBe(
      'Hỏi thêm về năm 2027',
    );
  });

  it('aligns cross-year chartEvidence (omitting 2026 transit when asking 2027) and guards INVARIANT_ONLY unknown-hour mode', async () => {
    const bundle = createMockBundle();
    const reportWith2026: WebExpertReportViewModel = {
      ...makeReport(2026),
      annualTransitSummary: {
        targetYear: 2026,
        yearCanChiVi: 'Bính Ngọ',
        nominalAge: 35,
        luuNienPalaceName: 'Mệnh',
        luuNienBranchVi: 'Dần',
        luuNienBranchIndex: 2,
        tieuHanPalaceName: 'Quan Lộc',
        tieuHanBranchVi: 'Hợi',
        tieuHanBranchIndex: 11,
        luuNienSihua: [],
        brightestMonths: [],
        defensiveMonths: [],
        plainSummaryVi: 'Lưu niên 2026 tập trung củng cố nền tảng.',
        expertSummaryVi: 'Lưu niên 2026 hội Tứ Hóa tại Mệnh.',
      },
      monthlyWave: [
        {
          lunarMonth: 1,
          branchIndex: 2,
          branchVi: 'Dần',
          palaceName: 'Mệnh',
          score: 82,
          tag: 'DINH_LOC',
          sihuaTags: ['L.Nguyệt Hóa Lộc'],
          headlineVi: 'Tháng 1 ÂL',
          plainSummaryVi: 'Khởi đầu thuận.',
          expertDetailVi: 'Khởi đầu thuận.',
          nenLamVi: [],
          canTranhVi: [],
        },
      ],
    };

    const crossSummary = buildCompactChartSummary(bundle, reportWith2026, 'plain', 2027);
    expect(crossSummary).toContain(
      '[NĂM ĐANG HỎI: 2027 — chỉ bám dữ kiện năm 2027 từ CĂN CỨ ĐỐI CHIẾU TẤT ĐỊNH, không trộn với năm 2026]',
    );
    expect(crossSummary).not.toContain('Tổng quan Lưu Niên 2026');
    expect(crossSummary).not.toContain('12 Lưu Nguyệt năm 2026');
    expect(crossSummary).toContain('Cung Mệnh');

    const invariantBundle = {
      ...bundle,
      activeSheet: {
        ...bundle.activeSheet,
        isInvariantMasked: true,
      },
    };
    const invariantReport: WebExpertReportViewModel = {
      ...reportWith2026,
      mode: 'INVARIANT_ONLY',
      targetYear: 2035,
      headline: {
        ...reportWith2026.headline,
        oneMinuteVerdictVi: 'Luận theo Bát Tự 3 Trụ (Năm – Tháng – Ngày).',
      },
    };
    const invSummary = buildCompactChartSummary(invariantBundle, invariantReport, 'plain', 2035);
    expect(invSummary).toContain(
      '[CHẾ ĐỘ BẢO TOÀN · CHƯA RÕ GIỜ SINH: CHỈ LUẬN THEO BÁT TỰ 3 TRỤ, TUYỆT ĐỐI KHÔNG SUY DIỄN 12 CUNG TỬ VI]',
    );
    expect(invSummary).not.toContain('cung Lưu Niên');
    expect(invSummary).not.toContain('12 Lưu Nguyệt');
    expect(invSummary).not.toContain('Cung Mệnh');

    render(
      <FloatingAiChatWidget
        profile={makeSyntheticProfile(2035)}
        bundle={invariantBundle}
        report={invariantReport}
        onInspectPalace={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('floating-ai-chat-fab'));
    const panel = screen.getByTestId('floating-ai-chat-panel');
    expect(panel.textContent).toContain('Bát Tự 3 Trụ · Chưa rõ giờ sinh');
    expect(panel.textContent).not.toContain('đối chiếu trực tiếp 12 cung');
    expect(panel.textContent).toContain('năm 2036');
    expect(panel.textContent).not.toContain('năm 2027');
  });

  it('handles extractTargetYearFromQuestion chaos edge cases, case-insensitive/nested think-strip, and spaced /100 sanitization', () => {
    expect(extractTargetYearFromQuestion('mục tiêu lương 2000 đô năm sau', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('sinh ngày 14/05/1992, năm sau', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('sinh vào năm 1995, năm sau', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('sn 1995 xem năm tới', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('0912-1995-88 năm sau', 2026)).toBe(2027);
    expect(extractTargetYearFromQuestion('mục tiêu lương 2000 đô có đạt không?', 2026)).toBe(2026);
    expect(extractTargetYearFromQuestion('tuổi 1992 sự nghiệp thế nào?', 2026)).toBe(2026);
    expect(extractTargetYearFromQuestion('chưa rõ năm nào', Number.NaN)).toBe(
      new Date().getFullYear(),
    );

    expect(stripResidualThinkBlocks('<THINK>internal</THINK>Visible')).toBe('Visible');
    expect(stripResidualThinkBlocks('<think><think>a</think>leaked</think>Clean')).toBe('Clean');
    expect(stripResidualThinkBlocks('Start<think lang="vi">unclosed tail')).toBe('Start');
    expect(stripResidualThinkBlocks('Orphan</think>Keep')).toBe('OrphanKeep');

    expect(sanitizeLegacyTuViScoreText('Cung Mệnh đạt 78 / 100 điểm')).not.toMatch(/\/\s*100/);
    expect(sanitizeLegacyTuViScoreText('Cung Mệnh đạt 78 / 100 điểm')).toContain('Thuận Lợi');
    expect(sanitizeLegacyTuViScoreText('Cung Quan đạt 85 / 100 (Đại Cát)')).toContain('thuộc bậc Đại Cát');
  });

  it('handles SSE CRLF chunk splits cleanly, and falls back to deterministic answer on truncated SSE (no done) or event: error', async () => {
    // 1. CRLF split across two chunks should still parse done cleanly
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeSseResponse([
        'event: delta\r\ndata: {"delta":"Bám Cung Quan Lộc."}\r\n\r\nevent: done\r',
        '\ndata: {"model":"test-crlf","guarded":false}\r\n\r\n',
      ]),
    );
    const crlfResult = await streamWorkerAiChat({
      chartEvidence: 'summary',
      messages: [{ role: 'user', content: 'Hỏi thử' }],
      readingMode: 'plain',
    });
    expect(crlfResult?.ok).toBe(true);
    expect(crlfResult?.replyMarkdown).toBe('Bám Cung Quan Lộc.');

    // 2. Truncated SSE without event: done -> typed network error
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeSseResponse(['event: delta\ndata: {"delta":"Cung Mệnh bị cắt ng"}\n\n']),
    );
    const truncatedResult = await streamWorkerAiChat({
      chartEvidence: 'summary',
      messages: [{ role: 'user', content: 'Hỏi thử' }],
      readingMode: 'plain',
    });
    expect(truncatedResult).toEqual({ ok: false, status: 'network_error' });

    // 3. event: error mid-stream -> discards partial text and triggers FloatingAiChatWidget deterministic fallback
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { questionText?: string };
        return new Response(
          JSON.stringify({ answer: makeQaAnswer('QA-ERR', body.questionText ?? '') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        return makeSseResponse([
          'event: delta\ndata: {"delta":"Đoạn rò rỉ cần hủy bỏ"}\n\n',
          'event: error\ndata: {"aborted":true,"guarded":true}\n\n',
        ]);
      }
      return new Response(null, { status: 404 });
    });

    render(
      <FloatingAiChatWidget
        profile={makeSyntheticProfile(2026)}
        bundle={createMockBundle()}
        report={makeReport(2026)}
        onInspectPalace={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('floating-ai-chat-fab'));
    fireEvent.change(screen.getByTestId('floating-chat-input'), {
      target: { value: 'Công danh năm nay thế nào?' },
    });
    fireEvent.click(screen.getByTestId('floating-chat-send-btn'));

    const badge = await screen.findByTestId('floating-chat-deterministic-badge');
    expect(badge.textContent).toContain('Đối chiếu lá số tất định');
    const replyText = screen.getByTestId('floating-chat-ai-reply').textContent ?? '';
    expect(replyText).toContain('Thiên Phủ miếu địa');
    expect(replyText).not.toContain('Đoạn rò rỉ cần hủy bỏ');
  });

  it('does not lock desktop body scroll when open, bumps panel z-[60], restores FAB focus on Escape, and locks scroll on mobile', async () => {
    const origWidth = window.innerWidth;
    document.body.style.overflow = '';
    try {
      Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1280 });
      const { unmount } = render(
        <FloatingAiChatWidget
          profile={makeSyntheticProfile(2026)}
          bundle={createMockBundle()}
          report={makeReport(2026)}
          onInspectPalace={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByTestId('floating-ai-chat-fab'));
      const panel = screen.getByTestId('floating-ai-chat-panel');
      expect(panel.className).toContain('z-[60]');
      expect(document.body.style.overflow).not.toBe('hidden');

      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByTestId('floating-ai-chat-panel')).toBeNull();
        expect(document.activeElement).toBe(screen.getByTestId('floating-ai-chat-fab'));
      });
      unmount();

      // Mobile (< 640px) locks body scroll while open and restores on Escape
      Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 375 });
      render(
        <FloatingAiChatWidget
          profile={makeSyntheticProfile(2026)}
          bundle={createMockBundle()}
          report={makeReport(2026)}
          onInspectPalace={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByTestId('floating-ai-chat-fab'));
      expect(document.body.style.overflow).toBe('hidden');
      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => {
        expect(document.body.style.overflow).toBe('');
      });
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: origWidth });
      document.body.style.overflow = '';
    }
  });

  it('routeHead dynamically updates canonical, html lang, title, description, and OG/Twitter tags across /, /vi/east, /en/west, and /agents', () => {
    applyRouteHead('studio');
    expect(document.documentElement.lang).toBe('vi');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://vanmenh-tuvi.vercel.app/vi/east',
    );
    expect(document.head.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('vi_VN');

    applyRouteHead('west');
    expect(document.documentElement.lang).toBe('en');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://vanmenh-tuvi.vercel.app/en/west',
    );
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      'https://vanmenh-tuvi.vercel.app/en/west',
    );
    expect(document.head.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('en_US');
    expect(document.title).toContain('WEST');

    applyRouteHead('agents');
    expect(document.documentElement.lang).toBe('vi');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://vanmenh-tuvi.vercel.app/agents',
    );

    applyRouteHead('landing');
    expect(document.documentElement.lang).toBe('vi');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://vanmenh-tuvi.vercel.app/',
    );
  });

  it('CodeRabbit PR #34 fixes: accepts sentence-ending punctuation after bare years and initializes demo chart on /vi/east?demo=1', () => {
    // #5: Trailing period/question/exclamation works while dot-joined dates stay rejected
    expect(extractTargetYearFromQuestion('Tôi muốn xem 2028.', 2026)).toBe(2028);
    expect(extractTargetYearFromQuestion('Vận hạn 2029?', 2026)).toBe(2029);
    expect(extractTargetYearFromQuestion('Ngày 15.05.2028 có tốt không?', 2026)).toBe(2026);
    expect(extractTargetYearFromQuestion('Mốc 2028.05.15 thế nào?', 2026)).toBe(2026);
    expect(extractTargetYearFromQuestion('Xác suất .2028 có ý nghĩa gì?', 2026)).toBe(2026);

    // #4: Direct load of /vi/east?demo=1 initializes the demo chart with hasCast=true
    const origUrl = window.location.href;
    try {
      window.history.replaceState(null, '', '/vi/east?demo=1');
      const state = getInitialEastState();
      expect(state.hasCast).toBe(true);
      expect(state.profile.id).toBe(DEMO_PROFILE_ID);
      expect(state.profile.hasBirthDate).toBe(true);
    } finally {
      window.history.replaceState(null, '', origUrl);
    }
  });

  it('unlocks Audio synchronously before await fetch() for iOS Safari, chunks >1200 char replies cleanly without splitting words/surrogates, and stops on opt-out', async () => {
    const callOrder: string[] = [];
    const ttsChunks: string[] = [];
    const createdAudios: Array<{
      src: string;
      volume: number;
      muted: boolean;
      onended: (() => void) | null;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }> = [];

    class MockGestureAudio {
      public src = '';
      public volume = 1;
      public muted = false;
      public currentTime = 0;
      public onended: (() => void) | null = null;
      public onerror: (() => void) | null = null;
      public onpause: (() => void) | null = null;
      public onplay: (() => void) | null = null;

      constructor() {
        createdAudios.push(this);
      }

      public play = vi.fn(() => {
        callOrder.push(this.src ? `play:${this.src}` : 'unlock-play');
        return Promise.resolve();
      });

      public pause = vi.fn(() => {
        callOrder.push('pause');
      });
    }

    vi.stubGlobal('Audio', MockGestureAudio);
    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation(() => `blob:chat-tts-${ttsChunks.length}`);
    const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const sentence =
      'Cung Quan Lộc có Thiên Phủ miếu địa nâng đỡ sự nghiệp vững bền theo năm tháng. ';
    const longReply = `${sentence.repeat(18)}Biểu tượng 🔮 cuối câu vẫn nguyên vẹn.`;
    expect(longReply.length).toBeGreaterThan(1300);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/expert/ask')) {
        return new Response(
          JSON.stringify({ answer: makeQaAnswer('QA-LONG', 'Luận giải dài') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/ai/chat')) {
        return makeSseResponse([
          `event: delta\ndata: ${JSON.stringify({ delta: longReply })}\n\n`,
          'event: done\ndata: {"model":"test-long","turnsUsed":1,"guarded":false}\n\n',
        ]);
      }
      if (url.includes('/ai/tts')) {
        callOrder.push('fetch:/ai/tts');
        const body = JSON.parse(String(init?.body ?? '{}')) as { text: string; voice: string };
        ttsChunks.push(body.text);
        return new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg' },
        });
      }
      return new Response(null, { status: 404 });
    });

    render(
      <FloatingAiChatWidget
        profile={makeSyntheticProfile(2026)}
        bundle={createMockBundle()}
        report={makeReport(2026)}
        onInspectPalace={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('floating-ai-chat-fab'));
    fireEvent.change(screen.getByTestId('floating-chat-input'), {
      target: { value: 'Hãy luận giải thật chi tiết giúp tôi?' },
    });
    fireEvent.click(screen.getByTestId('floating-chat-send-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('floating-chat-ai-reply').textContent).toContain('Biểu tượng 🔮');
    });

    // Click Nghe without opt-in -> privacy banner appears, 0 /ai/tts requests
    fireEvent.click(screen.getByTestId('floating-chat-tts-btn'));
    expect(ttsChunks).toHaveLength(0);
    const cloudToggle = screen.getByTestId('floating-chat-cloud-voice-toggle');
    fireEvent.click(cloudToggle);
    expect(cloudToggle.getAttribute('aria-checked')).toBe('true');

    // Click Nghe with opt-in -> synchronous unlock-play happens BEFORE fetch:/ai/tts
    fireEvent.click(screen.getByTestId('floating-chat-tts-btn'));
    await waitFor(() => {
      expect(ttsChunks).toHaveLength(1);
      expect(callOrder.some((e) => e.startsWith('play:blob:chat-tts-'))).toBe(true);
    });

    const unlockIdx = callOrder.indexOf('unlock-play');
    const fetchIdx = callOrder.indexOf('fetch:/ai/tts');
    expect(unlockIdx).toBeGreaterThanOrEqual(0);
    expect(fetchIdx).toBeGreaterThan(unlockIdx);

    // Advance chunk 1 -> chunk 2 plays cleanly, preserving 🔮 surrogate pair and full text
    act(() => {
      createdAudios[0]?.onended?.();
    });
    await waitFor(() => {
      expect(ttsChunks).toHaveLength(2);
    });
    for (const chunk of ttsChunks) {
      expect(chunk.length).toBeLessThanOrEqual(1100);
      expect(chunk).not.toMatch(/[\uD800-\uDBFF]$/);
      expect(chunk).not.toMatch(/^[\uDC00-\uDFFF]/);
    }
    expect(ttsChunks.join(' ')).toContain('Biểu tượng 🔮 cuối câu vẫn nguyên vẹn.');

    // Revoking opt-in mid-playback pauses audio cleanly
    fireEvent.click(cloudToggle);
    expect(cloudToggle.getAttribute('aria-checked')).toBe('false');
    expect(createdAudios[0]?.pause).toHaveBeenCalled();

    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});
