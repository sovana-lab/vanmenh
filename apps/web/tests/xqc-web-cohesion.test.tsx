/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeWestNatal,
  computeWestTransits,
  computeWestVedic,
} from '../../../api/_lib/westEngine';
import { AgentsGuidePage } from '../src/components/AgentsGuidePage';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { AiThaySoCard } from '../src/components/expert/AiThaySoCard';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { THEME_STORAGE_KEY } from '../src/lib/theme';
import {
  createBlankBirthProfile,
  saveProfileToStorage,
  type BirthProfileState,
} from '../src/lib/urlState';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { WestApp } from '../src/west/WestApp';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'xqc-synth-01',
    fullName: 'Trần Minh Kiểm Thử',
    gender: 'female',
    year: 1992,
    month: 4,
    day: 18,
    hour: 10,
    minute: 15,
    birthLocation: 'Đà Nẵng',
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    ...overrides,
  };
}

function makeCohesionReport(targetYear = 2026): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge: targetYear - 1992 + 1,
    headline: {
      archetypeTitleVi: 'Tử Phủ Vũ Tướng · Vững nền tảng và chủ động',
      oneMinuteVerdictVi: 'Nền tảng Mệnh vững giúp giữ nhịp ổn định trong công việc dài hạn.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 32–41 tuổi tại cung Phúc Đức.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 48,
        riskPercent: 52,
        headlineVi: 'Điểm cần lưu tâm nhất: Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Cần minh bạch điều khoản khi hợp tác.',
        remedyVi: 'Ghi rõ thỏa thuận bằng văn bản.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [
      'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
    ].map((branchVi, idx) => ({
      branchIndex: idx,
      branchVi,
      palaceName: [
        'Tật Ách', 'Tài Bạch', 'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Phu Thê',
        'Nô Bộc', 'Thiên Di', 'Điền Trạch', 'Quan Lộc', 'Huynh Đệ', 'Tử Tức',
      ][idx]!,
      score: idx === 6 ? 48 : 74,
      tierVi: idx === 6 ? 'Cần Lưu Tâm' : 'Thuận Lợi',
      isVoChinhDieu: false,
      effectiveMajorStars: ['Thiên Phủ (Miếu)'],
      catStars: ['Văn Xương'],
      satStars: idx === 6 ? ['Đà La'] : [],
      externalSupports: [],
      externalPressures: [],
      tuanTrietFlags: [],
      summaryVi: 'Tóm tắt cung rõ ràng.',
    })),
    monthlyWave: Array.from({ length: 12 }, (_, idx) => ({
      lunarMonth: idx + 1,
      branchIndex: idx,
      branchVi: 'Dần',
      palaceName: 'Mệnh',
      score: idx === 3 ? 89 : idx === 7 ? 41 : 67,
      tag: idx === 3 ? 'DINH_LOC' : idx === 7 ? 'DAY_HAN' : 'BINH',
      sihuaTags: ['L.Nguyệt Hóa Lộc'],
      headlineVi: `Tháng ${idx + 1} ÂL · Cung Mệnh (Dần)`,
      plainSummaryVi: `Nhịp vận tháng ${idx + 1} Âm lịch rõ ràng.`,
      expertDetailVi: `Phân tích chuyên sâu Lưu Nguyệt tháng ${idx + 1}.`,
      nenLamVi: [`Ưu tiên hoàn thành mục tiêu tháng ${idx + 1}.`],
      canTranhVi: [`Tránh nóng vội trong tháng ${idx + 1}.`],
    })),
    annualTransitSummary: {
      targetYear,
      yearCanChiVi: targetYear === 2027 ? 'Đinh Mùi' : 'Bính Ngọ',
      nominalAge: targetYear - 1992 + 1,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchIndex: 9,
      luuNienBranchVi: 'Dậu',
      tieuHanPalaceName: 'Mệnh',
      tieuHanBranchIndex: 2,
      tieuHanBranchVi: 'Dần',
      luuNienSihua: [
        {
          transform: 'Hóa Lộc',
          starName: 'Thiên Đồng',
          palaceName: 'Tài Bạch',
          branchIndex: 1,
          branchVi: 'Sửu',
        },
      ],
      brightestMonths: [
        {
          lunarMonth: 4,
          palaceName: 'Mệnh',
          branchVi: 'Dần',
          score: 89,
          reasonVi: 'Đỉnh Lộc thuận mở rộng kế hoạch.',
        },
      ],
      defensiveMonths: [
        {
          lunarMonth: 8,
          palaceName: 'Thiên Di',
          branchVi: 'Mùi',
          score: 41,
          reasonVi: 'Đáy Hạn nên giữ nhịp an toàn.',
        },
      ],
      plainSummaryVi: `Năm ${targetYear} thuận lợi củng cố năng lực lõi và mở rộng đều tay.`,
      expertSummaryVi: `Lưu Niên nhập Quan Lộc (Dậu), Lưu Hóa Lộc chiếu Tài Bạch.`,
    },
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Dậu',
          hintVi: 'Cung Quan Lộc (Dậu): Thiên Phủ vững thế quản trị.',
          defaultQuestionVi: 'Hướng phát triển sự nghiệp nào phù hợp với tôi?',
        },
        {
          id: 'tien-bac',
          labelVi: 'Tiền bạc',
          hanSeal: '財',
          focusPalaceName: 'Tài Bạch',
          focusBranchVi: 'Sửu',
          hintVi: 'Cung Tài Bạch (Sửu): giữ dòng tiền kỷ luật.',
          defaultQuestionVi: 'Cách quản trị tài chính an toàn trong năm nay?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Cung Quan Lộc · Định hướng bước ngoặt sự nghiệp',
          questionVi: 'Năm nay nên giữ ổn định hay chuyển vị trí công việc?',
        },
      ],
    },
  };
}

describe('XQC-SWARM Track VM-3: Full-Web Feature Cohesion & Polish', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('1. BaziLiuyaoPanel supports liuyao-only standalone mode and crisp realm5 editorial kickers with roving tablist a11y', () => {
    const bundle = createMockBundle();

    const liuyaoOnly = render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            mode="liuyao-only"
            hasBirthDate
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.getByTestId('liuyao-standalone-panel')).toBeTruthy();
    expect(screen.getByText('LỤC HÀO CHU DỊCH · MAI HOA & 3 ĐỒNG XU')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Gieo Quẻ Lục Hào' })).toBeTruthy();
    expect(screen.queryByRole('tablist', { name: /Chuyển đổi Tứ Trụ Bát Tự/i })).toBeNull();
    liuyaoOnly.unmount();

    const onChangeSection = vi.fn();
    render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            mode="realm5"
            hasBirthDate
            onChangeSection={onChangeSection}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.getByTestId('realm5-editorial-kicker').textContent).toBe(
      'TỨ TRỤ BÁT TỰ · TỬ BÌNH CHÂN THUYÊN',
    );
    const tablist = screen.getByRole('tablist', {
      name: 'Chuyển đổi Tứ Trụ Bát Tự và Gieo Quẻ Lục Hào',
    });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');

    tabs[0]!.focus();
    fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' });
    expect(onChangeSection).toHaveBeenCalledWith('gieo-que');
    expect(screen.getByTestId('realm5-editorial-kicker').textContent).toBe(
      'LỤC HÀO CHU DỊCH · MAI HOA & 3 ĐỒNG XU',
    );
  });

  it('2. HourSourceCheck renders 2-step guided Khảo Giờ Sinh stepper with inviting Bước 2 entry and preserves anti-guess guardrails', () => {
    const onOpenBayesian = vi.fn();
    const onChange = vi.fn();
    render(
      <HourSourceCheck
        profile={makeSyntheticProfile({ hasBirthTime: false, hourCertaintyMode: 'UNKNOWN' })}
        onChange={onChange}
        onRead={vi.fn()}
        onOpenBayesianRectification={onOpenBayesian}
      />,
    );

    const stepper = screen.getByTestId('khao-gio-stepper');
    expect(stepper.textContent).toContain('Bước 1 · Đang ở đây');
    expect(stepper.textContent).toContain('Kiểm tra nguồn giờ & đối chiếu 2 khung giờ nghi vấn');
    expect(stepper.textContent).toContain('Bước 2 · Tùy chọn');
    expect(stepper.textContent).toContain('Khảo nghiệm mốc đời thực bằng mô hình xác suất (Bayesian)');

    // Strict anti-guess guardrails remain intact
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText(/mốc cuộc đời|bỏ qua câu hỏi|%/i)).toBeNull();

    // Direct inviting Bước 2 CTA right inside the stepper triggers Bayesian flow cleanly
    const step2Btn = screen.getByTestId('khao-gio-step2-cta');
    expect((step2Btn as HTMLElement).style.minHeight).toBe('44px');
    fireEvent.click(step2Btn);
    expect(onOpenBayesian).toHaveBeenCalledTimes(1);

    // Bottom entry button remains intact as well
    expect(screen.getByTestId('open-bayesian-rectification-btn')).toBeTruthy();
  });

  it('3. ExpertQaTab adds editorial kicker, Sao chép câu trả lời button, and purges Sparkles across ExpertQaTab & AiThaySoCard', async () => {
    const bundle = createMockBundle();
    const report = makeCohesionReport(2026);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          answer: {
            code: 'VM-XQC-QA-01',
            mode: 'FULL',
            topicId: 'cong-danh',
            topicLabelVi: 'Công danh',
            hanSeal: '官',
            questionEchoVi: 'Năm nay nên giữ ổn định hay chuyển vị trí công việc?',
            focusYear: 2026,
            stepsTraceVi: ['Xét Cung Quan Lộc'],
            verdictVi: 'Nên giữ vị trí lõi trong 6 tháng đầu và mở rộng nửa cuối năm.',
            starAnalysisVi: 'Cung Quan Lộc hội cát tinh giúp giữ thế ổn định.',
            timingAnalysisVi: 'Tháng 4 Âm lịch thuận cho bước tiến nghề nghiệp.',
            cautionAndAdviceVi: 'Tránh ký kết vội khi chưa kiểm tra đủ điều khoản.',
            evidence: {
              focusPalaces: [
                {
                  palaceName: 'Quan Lộc',
                  branchVi: 'Dậu',
                  branchIndex: 9,
                  relationVi: 'Bản Cung',
                  keyStars: ['Thiên Phủ'],
                  tuanTriet: [],
                  sihuaTags: [],
                },
              ],
              classicalCitations: [],
            },
            disclaimerVi: 'Nội dung tham khảo theo lá số.',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { container } = render(
      <ExpertQaTab
        profile={makeSyntheticProfile()}
        bundle={bundle}
        report={report}
        onInspectPalace={vi.fn()}
      />,
    );

    expect(screen.getByTestId('expert-qa-kicker').textContent).toBe(
      'HỎI CHUYÊN GIA · ĐỐI CHIẾU LÁ SỐ TRỰC TIẾP',
    );
    expect(container.querySelector('.lucide-sparkles')).toBeNull();
    expect(container.textContent).not.toContain('✨');

    // Submit suggested question -> verify deterministic answer card + Sao chép câu trả lời button
    fireEvent.click(screen.getByRole('button', { name: /Định hướng bước ngoặt sự nghiệp/i }));
    const answerCard = await screen.findByTestId('expert-qa-deterministic-answer');
    expect(answerCard.textContent).toContain('CHUYÊN GIA TRẢ LỜI · CÔNG DANH');
    expect(answerCard.textContent).toContain('Đối chiếu lá số tất định');

    const copyBtn = screen.getByTestId('qa-copy-answer-btn');
    expect(copyBtn.textContent).toContain('Sao chép câu trả lời');
    await act(async () => {
      fireEvent.click(copyBtn);
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).toContain('VM-XQC-QA-01');
    expect(writeText.mock.calls[0]?.[0]).toContain('Nên giữ vị trí lõi');
    expect(copyBtn.textContent).toContain('Đã sao chép');

    // AiThaySoCard also contains zero Sparkles in DOM and source
    const aiRender = render(<AiThaySoCard bundle={bundle} report={report} />);
    expect(aiRender.container.querySelector('.lucide-sparkles')).toBeNull();
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    for (const rel of [
      '../src/components/expert/ExpertQaTab.tsx',
      '../src/components/expert/AiThaySoCard.tsx',
      '../src/west/WestApp.tsx',
    ]) {
      const src = fs.readFileSync(path.resolve(testDir, rel), 'utf8');
      expect(src, `${rel} must not contain Sparkles`).not.toMatch(/\bSparkles\b/);
    }
  });

  it('4. ExpertOverviewTab renders visible <h1>, editorial kicker, year switcher, and interactive 12-month SVG wave chart in BOTH plain and expert modes', () => {
    const bundle = createMockBundle();
    const report = makeCohesionReport(2026);
    const onChangeTargetYear = vi.fn();

    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        readingMode="plain"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
        onChangeTargetYear={onChangeTargetYear}
      />,
    );

    // Visible H1 (NOT sr-only) + editorial kicker
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.className).not.toContain('sr-only');
    expect(h1.textContent).toContain('Năm 2026');
    expect(screen.getByTestId('annual-editorial-kicker').textContent).toBe(
      'VẬN HẠN THEO NĂM & 12 LƯU NGUYỆT',
    );

    // Year switcher bar includes targetYear - 1, targetYear, targetYear + 1
    const switcher = screen.getByTestId('annual-year-quick-switcher');
    expect(within(switcher).getByTestId('annual-year-pill-2025')).toBeTruthy();
    expect(within(switcher).getByTestId('annual-year-pill-2026')).toBeTruthy();
    expect(within(switcher).getByTestId('annual-year-pill-2027')).toBeTruthy();
    fireEvent.click(within(switcher).getByTestId('annual-year-pill-2027'));
    expect(onChangeTargetYear).toHaveBeenCalledWith(2027);

    // P0: Interactive 12-month SVG wave chart is rendered in plain mode too (not hidden behind !isPlain)
    const waveBox = screen.getByTestId('annual-monthly-wave-chart');
    const svg = waveBox.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('aria-label')).toContain('12 tháng âm lịch năm 2026');
    // Fluid 360px mobile safety: no rigid minWidth on SVG
    expect((svg as SVGSVGElement).style.minWidth).toBe('');

    // Interactive month button updates plain selected month card
    const t6Btn = within(waveBox).getByRole('button', { name: /^T6/ });
    fireEvent.click(t6Btn);
    expect(t6Btn.getAttribute('aria-pressed')).toBe('true');
    expect(waveBox.textContent).toContain('Nhịp vận tháng 6 Âm lịch rõ ràng.');
  });

  it('5. AgentsGuidePage includes Goose, Zed, Cline, Roo Code for both Remote & Local MCP and fixes dead ChatGPT link & stale counts', () => {
    const { container } = render(<AgentsGuidePage onBack={vi.fn()} />);

    // Dead ChatGPT plugins link is gone, replaced with OpenAI MCP docs
    expect(container.querySelector('a[href="https://chatgpt.com/plugins"]')).toBeNull();
    expect(container.querySelector('a[href="https://platform.openai.com/docs/mcp"]')).toBeTruthy();

    // Stale copy purged
    const fullText = container.textContent ?? '';
    expect(fullText).not.toContain('Hợp Bàn 3 chế độ');
    expect(fullText).toContain('Hợp Bàn 4 chế độ');
    expect(fullText).toContain('Bạn Bè–Đồng Nghiệp');
    expect(fullText).not.toContain('14 công cụ lõi');
    expect(fullText).toContain('16 công cụ cục bộ');

    // Remote MCP tabs: Goose (YAML), Zed, Cline, Roo Code
    const remoteTablist = screen.getByRole('tablist', {
      name: 'Cấu hình Remote MCP theo ứng dụng',
    });
    for (const [label, expectedToken] of [
      ['Goose', 'type: streamable_http'],
      ['Zed', '"context_servers"'],
      ['Cline', '"type": "streamableHttp"'],
      ['Roo Code', '"type": "streamable-http"'],
    ] as const) {
      const tab = within(remoteTablist).getByRole('tab', { name: label });
      expect((tab as HTMLElement).style.minHeight).toBe('44px');
      fireEvent.click(tab);
      const panel = document.getElementById('remote-mcp-panel');
      expect(panel?.textContent).toContain(expectedToken);
      expect(panel?.textContent).toContain('https://vanmenh-tuvi.vercel.app/api/mcp');
    }

    // Local Stdio MCP tabs: Goose (YAML), Zed, Cline, Roo Code
    const localTablist = screen.getByRole('tablist', {
      name: 'Chọn ứng dụng AI Agent cục bộ',
    });
    for (const [label, expectedToken] of [
      ['Goose (Local)', 'cmd: npx'],
      ['Zed (Local)', '"context_servers"'],
      ['Cline (Local)', '"sovana-mcp"'],
      ['Roo Code (Local)', '"sovana-mcp"'],
    ] as const) {
      const tab = within(localTablist).getByRole('tab', { name: label });
      expect((tab as HTMLElement).style.minHeight).toBe('44px');
      fireEvent.click(tab);
      const panel = document.getElementById('local-mcp-panel');
      expect(panel?.textContent).toContain(expectedToken);
      expect(panel?.textContent).toContain('sovana-mcp');
    }
  });

  it('6. WestApp syncs theme with readStoredTheme, routes East return link to /vi/east, and imports saved Tử Vi profile in 1 click', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'hoang-giay');
    saveProfileToStorage(makeSyntheticProfile());

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = JSON.parse(String(init?.body ?? '{}'));
        if (url === '/api/west/natal') {
          return new Response(JSON.stringify(computeWestNatal(body)), { status: 200 });
        }
        if (url === '/api/west/transits') {
          return new Response(JSON.stringify(computeWestTransits(body)), { status: 200 });
        }
        if (url === '/api/west/vedic') {
          return new Response(JSON.stringify(computeWestVedic(body)), { status: 200 });
        }
        return new Response('{}', { status: 200 });
      }),
    );

    const onSwitchToEast = vi.fn();
    render(<WestApp onSwitchToEast={onSwitchToEast} />);

    // Initial theme synced from hoàng-giấy -> almanac light
    const root = await screen.findByTestId('west-app-root');
    expect(root.getAttribute('data-west-theme')).toBe('almanac');

    await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });

    // 1-click "Nạp hồ sơ từ Tử Vi" loads saved synthetic profile (1992-04-18 10:15 Đà Nẵng)
    const importBtn = screen.getByTestId('west-import-east-profile-btn');
    fireEvent.click(importBtn);

    expect((screen.getByTestId('west-input-name') as HTMLInputElement).value).toBe('Trần Minh Kiểm Thử');
    expect((screen.getByTestId('west-input-date') as HTMLInputElement).value).toBe('1992-04-18');
    expect((screen.getByTestId('west-input-time') as HTMLInputElement).value).toBe('10:15');
    expect((screen.getByTestId('west-input-lat') as HTMLInputElement).value).toBe('16.0544');
    expect((screen.getByTestId('west-input-lon') as HTMLInputElement).value).toBe('108.2022');
    expect(screen.getByTestId('west-import-east-profile-status').textContent).toContain('1992-04-18');

    // Switch to Vietnamese UI and verify Vietnamese return link & mode labels
    fireEvent.click(screen.getByTestId('west-lang-vi'));
    const eastLink = screen.getByTestId('world-switch-east') as HTMLAnchorElement;
    expect(eastLink.getAttribute('href')).toBe('/vi/east');
    expect(eastLink.textContent).toContain('Tử Vi & Bát Tự Phương Đông');
    expect(screen.getByTestId('west-mode-natal').textContent).toBe('Bản Đồ Gốc');
    expect(screen.getByTestId('west-mode-transits').textContent).toBe('Quá Cảnh');
    expect(screen.getByTestId('west-mode-vedic').textContent).toBe('Vệ Đà · Jyotish');

    // Clicking East return link invokes onSwitchToEast AND routes to /vi/east
    fireEvent.click(eastLink);
    expect(onSwitchToEast).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/vi/east');
    });
  });
});
