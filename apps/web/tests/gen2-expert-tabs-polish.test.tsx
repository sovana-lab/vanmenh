import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { ExpertQaTab, formatExpertPalaceCopy } from '../src/components/expert/ExpertQaTab';
import { DEMO_PRESETS } from '../src/lib/urlState';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

function createPolishReport(targetYear = 2026): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge: targetYear - 2006 + 1,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Vững chuyên môn và điềm tĩnh',
      oneMinuteVerdictVi: 'Nền tảng Mệnh sáng giúp bạn giữ nhịp ổn định trong công việc dài hạn.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 14–23 tuổi tại cung Phụ Mẫu.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 44,
        riskPercent: 56,
        headlineVi: 'Điểm cần lưu tâm nhất: Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Cần rõ ràng giới hạn khi hợp tác hoặc đứng tên giúp người khác.',
        remedyVi: 'Giữ thỏa thuận bằng văn bản và phân định trách nhiệm rành mạch.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: [
      {
        id: 'asp-0',
        titleVi: 'Công việc & Định hướng',
        subtitleVi: 'Quan Lộc (Hợi)',
        plainProseVi: 'Hợp môi trường có chiều sâu chuyên môn.',
        keyTakeawayVi: 'Ưu tiên tích lũy tay nghề lõi.',
        palacesUsed: ['Quan Lộc', 'Mệnh', 'Tài Bạch'],
        starsUsed: ['Thiên Cơ', 'Thiên Lương'],
        citations: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
            quoteVi: 'Cơ Lương hội chiếu chủ mưu lược vững vàng.',
          },
        ],
      },
    ],
    pastYears: [
      {
        year: targetYear - 1,
        yearCanChiVi: 'Ất Tỵ',
        nominalAge: targetYear - 2006,
        luuNienPalaceName: 'Quan Lộc',
        luuNienBranchVi: 'Hợi',
        tieuHanPalaceName: 'Mệnh',
        activeDaiHanPalaceName: 'Phụ Mẫu',
        transitTags: ['Lưu Niên: Quan Lộc', 'Hóa Khoa chiếu'],
        headlineVi: `Năm ${targetYear - 1} · Dựng nền tảng`,
        summaryVi: 'Trọng tâm xoay quanh học tập và kỷ luật cá nhân.',
        checkPromptVi: 'Năm ngoái có phải giai đoạn bạn định hình lại mục tiêu không?',
        tone: 'CAT',
      },
    ],
    palaceScores: [
      'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
    ].map((branchVi, idx) => ({
      branchIndex: idx,
      branchVi,
      palaceName: [
        'Tật Ách', 'Tài Bạch', 'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Phu Thê',
        'Nô Bộc', 'Thiên Di', 'Điền Trạch', 'Quan Lộc', 'Huynh Đệ', 'Tử Tức',
      ][idx]!,
      score: idx === 6 ? 44 : 74,
      tierVi: idx === 6 ? 'Báo Động' : 'Thuận Lợi',
      annualDelta: idx === 9 ? 6 : 0,
      annualYear: idx === 9 ? targetYear : undefined,
      annualScore: idx === 9 ? 80 : undefined,
      isVoChinhDieu: false,
      effectiveMajorStars: ['Thiên Cơ (Miếu)'],
      catStars: ['Văn Xương'],
      satStars: idx === 6 ? ['Kình Dương'] : [],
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
      score: idx === 1 ? 88 : idx === 2 ? 42 : 68,
      tag: idx === 1 ? 'DINH_LOC' : idx === 2 ? 'DAY_HAN' : 'BINH',
      sihuaTags: ['L.Nguyệt Hóa Lộc', 'L.Nguyệt Hóa Khoa'],
      headlineVi: `Tháng ${idx + 1} ÂL · Cung Mệnh (Dần)`,
      plainSummaryVi: `Tóm lược đời thường tháng ${idx + 1}.`,
      expertDetailVi: `Phân tích chuyên sâu Lưu Nguyệt tháng ${idx + 1}.`,
      nenLamVi: ['Ưu tiên việc cốt lõi.'],
      canTranhVi: ['Tránh quyết định vội vàng.'],
    })),
    annualTransitSummary: {
      targetYear,
      yearCanChiVi: targetYear === 2026 ? 'Bính Ngọ' : 'Mậu Thân',
      nominalAge: targetYear - 2006 + 1,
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
        {
          transform: 'Hóa Khoa',
          starName: 'Văn Xương',
          palaceName: 'Quan Lộc',
          branchIndex: 9,
          branchVi: 'Dậu',
        },
      ],
      brightestMonths: [
        {
          lunarMonth: 2,
          palaceName: 'Mệnh',
          branchVi: 'Dần',
          score: 88,
          reasonVi: 'Đỉnh Lộc hội cát hóa.',
        },
      ],
      defensiveMonths: [
        {
          lunarMonth: 3,
          palaceName: 'Phụ Mẫu',
          branchVi: 'Mão',
          score: 42,
          reasonVi: 'Đáy Hạn cần giữ nhịp.',
        },
      ],
      plainSummaryVi: `Năm ${targetYear} mở hướng rõ ở công việc, thuận nhất vào tháng 2 ÂL.`,
      expertSummaryVi: `Lưu Niên nhập cung Quan Lộc (Dậu), Lưu Hóa Lộc chiếu Tài Bạch.`,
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
          focusBranchVi: 'Hợi',
          hintVi: '| cung Quan Lộc (Hợi): Thiên Lương (Đắc) · tam hợp Mệnh–Tài–Quan.',
          defaultQuestionVi: 'Hướng sự nghiệp nào hợp với tôi?',
        },
        {
          id: 'nam-hien-tai',
          labelVi: `Năm ${targetYear}`,
          hanSeal: '年',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Dậu',
          hintVi: `Lưu Niên ${targetYear}: cung Quan Lộc (Dậu): Thiên Đồng (Miếu).`,
          defaultQuestionVi: `Năm ${targetYear} có cơ hội gì nổi bật?`,
        },
        {
          id: 'tien-bac',
          labelVi: 'Tiền bạc',
          hanSeal: '財',
          focusPalaceName: 'Tài Bạch',
          focusBranchVi: 'Sửu',
          hintVi: '   |   ',
          defaultQuestionVi: 'Cách giữ tiền bền vững?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: '| cung Quan Lộc · Bước ngoặt công việc',
          questionVi: 'Năm nay nên chuyển hướng công việc hay giữ ổn định?',
        },
        {
          topicId: 'tien-bac',
          labelVi: 'Tài chính · Quản trị dòng tiền',
          questionVi: 'Cách quản trị dòng tiền an toàn trong năm nay?',
        },
      ],
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Gen-2 Expert Tabs Editorial Polish', () => {
  it('source guard: purges all Sparkles imports, sparkle emoji, and backdrop-filter in owned expert tabs', () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const ownedFiles = [
      path.resolve(testDir, '../src/components/expert/ExpertQaTab.tsx'),
      path.resolve(testDir, '../src/components/expert/ExpertOverviewTab.tsx'),
    ];

    for (const filePath of ownedFiles) {
      const src = fs.readFileSync(filePath, 'utf8');
      expect(src, `${path.basename(filePath)} must not import or render Sparkles`).not.toMatch(/\bSparkles\b/);
      expect(src, `${path.basename(filePath)} must not contain sparkle emoji`).not.toContain('✨');
      expect(src, `${path.basename(filePath)} must not contain backdrop-filter`).not.toMatch(/backdrop-blur|backdrop-filter/i);
    }
  });

  it('formatExpertPalaceCopy strips orphan leading separators and capitalizes Cung citations cleanly', () => {
    expect(
      formatExpertPalaceCopy('| cung Quan Lộc (Hợi): Thiên Lương · tam hợp Mệnh–Tài–Quan.'),
    ).toBe('Cung Quan Lộc (Hợi): Thiên Lương · tam hợp Mệnh–Tài–Quan.');
    expect(
      formatExpertPalaceCopy('cung Quan Lộc (Dậu): Vô Chính Diệu · tam hợp Mệnh–Tài–Quan.'),
    ).toBe('Cung Quan Lộc (Dậu): Vô Chính Diệu · tam hợp Mệnh–Tài–Quan.');
    expect(
      formatExpertPalaceCopy('Lưu Niên 2026: cung Quan Lộc (Dậu): Thiên Đồng.'),
    ).toBe('Lưu Niên 2026: Cung Quan Lộc (Dậu): Thiên Đồng.');
    expect(formatExpertPalaceCopy('Thiên Cơ · | · cung Tài Bạch')).toBe(
      'Thiên Cơ · Cung Tài Bạch',
    );
    expect(formatExpertPalaceCopy('  |  ·  ')).toBe('');
  });

  it('ExpertQaTab: renders zero sparkles, capitalized Cung Quan Lộc without orphan |, and >=44px editorial controls', async () => {
    const bundle = createMockBundle();
    const report = createPolishReport(2026);
    const onInspectPalace = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          answer: {
            code: 'VM-POLISH-01',
            mode: 'FULL',
            topicId: 'cong-danh',
            topicLabelVi: 'Công danh',
            hanSeal: '官',
            questionEchoVi: 'Năm nay nên chuyển hướng công việc hay giữ ổn định?',
            focusYear: 2026,
            stepsTraceVi: ['Xét Cung Quan Lộc'],
            verdictVi: 'Ưu tiên củng cố chuyên môn trước khi mở rộng.',
            starAnalysisVi: 'Cung Quan Lộc có Thiên Lương giữ thế ổn định.',
            timingAnalysisVi: 'Nửa cuối năm thuận mở dự án mới.',
            cautionAndAdviceVi: 'Tránh thay đổi đột ngột khi chưa đủ nguồn lực.',
            evidence: {
              focusPalaces: [
                {
                  palaceName: 'Quan Lộc',
                  branchVi: 'Hợi',
                  branchIndex: 11,
                  relationVi: 'Chính cung',
                  keyStars: ['Thiên Lương'],
                  tuanTriet: [],
                  sihuaTags: [],
                },
              ],
              classicalCitations: [],
            },
            disclaimerVi: 'Nội dung tham khảo.',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { container } = render(
      <ExpertQaTab
        profile={DEMO_PRESETS[0]!.profile}
        bundle={bundle}
        report={report}
        onInspectPalace={onInspectPalace}
      />,
    );

    // Zero sparkle emoji or lucide-sparkles SVG anywhere in DOM
    expect(container.textContent).not.toContain('✨');
    expect(container.querySelector('.lucide-sparkles')).toBeNull();

    // Topic hint strips leading `|` and capitalizes `Cung Quan Lộc`
    const hint = screen.getByTestId('expert-qa-topic-hint');
    expect(hint.textContent).toBe('Cung Quan Lộc (Hợi): Thiên Lương (Đắc) · tam hợp Mệnh–Tài–Quan.');
    expect(hint.textContent).not.toMatch(/^\s*\|/);
    expect(hint.textContent).not.toContain('cung Quan Lộc');

    // Switching to Năm 2026 capitalizes `Cung Quan Lộc` after colon
    fireEvent.click(screen.getByRole('button', { name: 'Năm 2026' }));
    expect(screen.getByTestId('expert-qa-topic-hint').textContent).toBe(
      'Lưu Niên 2026: Cung Quan Lộc (Dậu): Thiên Đồng (Miếu).',
    );

    // Switching to a topic with separator-only hint hides the hint cleanly (no orphan `|`)
    fireEvent.click(screen.getByRole('button', { name: 'Tiền bạc' }));
    expect(screen.queryByTestId('expert-qa-topic-hint')).toBeNull();

    // Switch back to Công danh (Gen-8 strict topic scoping hides Công danh prompts under Tiền bạc)
    fireEvent.click(screen.getByRole('button', { name: 'Công danh' }));

    // Suggestion buttons sanitize leading `|` & lowercase `cung` and have >=44px touch targets
    const suggestedBtn = screen.getByRole('button', {
      name: /Cung Quan Lộc · Bước ngoặt công việc/,
    });
    expect(suggestedBtn.textContent).not.toContain('|');
    expect(suggestedBtn.className).toContain('min-h-[44px]');

    // Floating AI chat launcher button has >=44px touch target and no Sparkles icon
    const floatingChatBtn = screen.getByTestId('expert-qa-open-floating-chat');
    expect(floatingChatBtn).toBeTruthy();
    expect(floatingChatBtn.className).toContain('min-h-[44px]');
    expect(floatingChatBtn.querySelector('.lucide-sparkles')).toBeNull();

    // Submitting suggested question renders capitalized palace jump button
    fireEvent.click(suggestedBtn);
    const jumpBtn = await screen.findByTestId('qa-inspect-palace-11');
    expect(jumpBtn.textContent).toContain('Soi Cung Quan Lộc (Hợi)');
    expect(jumpBtn.className).toContain('min-h-[44px]');
    fireEvent.click(jumpBtn);
    expect(onInspectPalace).toHaveBeenCalledWith(11);
  });

  it('ExpertOverviewTab: shows Can Chi & lunar age in top-right meta without duplicating "12 Lưu Nguyệt năm {year}", uses compact right-aligned toggle, and renders hairline metadata', () => {
    const currentVnYear = new Date(Date.now() + 7 * 60 * 60 * 1000).getUTCFullYear();
    const customTargetYear = currentVnYear + 2;
    const bundle = createMockBundle();
    const reportCustom = createPolishReport(customTargetYear);
    const expectedMeta = `${reportCustom.annualTransitSummary!.yearCanChiVi} · ${reportCustom.nominalAge} tuổi Âm`;

    const { container } = render(
      <ExpertOverviewTab
        bundle={bundle}
        report={reportCustom}
        readingMode="expert"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
        onChangeTargetYear={vi.fn()}
      />,
    );

    // Zero sparkle emoji anywhere and zero Sparkles SVGs in ExpertOverviewTab-owned sections
    expect(container.textContent).not.toContain('✨');
    expect(screen.getByTestId('overview-hero-section').querySelector('.lucide-sparkles')).toBeNull();
    expect(screen.getByTestId('overview-astronomy-strip').querySelector('.lucide-sparkles')).toBeNull();
    expect(screen.getByTestId('annual-editorial-meta').querySelector('.lucide-sparkles')).toBeNull();
    expect(screen.getByTestId('annual-months-toggle-bar').querySelector('.lucide-sparkles')).toBeNull();
    expect(screen.getByTestId('palace-scores-section').querySelector('.lucide-sparkles')).toBeNull();
    const handbookBtn = screen.getByRole('button', { name: /Đọc Luận Giải \(6 Chương\)/i });
    expect(handbookBtn.querySelector('.lucide-sparkles')).toBeNull();

    // Freemium copy purged; top-right editorial meta shows Can Chi + lunar age (not duplicate 12 Lưu Nguyệt)
    expect(screen.queryByText(/Mở miễn phí đủ 12\/12 tháng/i)).toBeNull();
    const editorialMeta = screen.getByTestId('annual-editorial-meta');
    expect(editorialMeta.textContent).toContain(expectedMeta);
    expect(editorialMeta.textContent).not.toMatch(/12 lưu nguyệt năm/i);
    expect(editorialMeta.textContent).toContain(`Đang xem riêng năm ${customTargetYear}`);
    // Hairline typographic metadata — no boxed pill background on the custom-year label
    const customYearLabel = within(editorialMeta).getByTestId('custom-year-badge');
    expect(customYearLabel.className).not.toContain('bg-[');

    // Left-aligned editorial section header paired on one horizontal bar with right-aligned toggle
    const toggleBar = screen.getByTestId('annual-months-toggle-bar');
    expect(toggleBar.className).toContain('justify-between');
    expect(toggleBar.className).toContain('flex-wrap');
    expect(toggleBar.className).toContain('border-t');
    const toggleHeader = within(toggleBar).getByTestId('annual-months-toggle-header');
    expect(toggleHeader.textContent).toBe(`12 Lưu Nguyệt năm ${customTargetYear} · Điểm nhấn theo tháng`);
    expect(toggleHeader.querySelector('span')?.className).toContain('uppercase');
    const annualMatches =
      screen
        .getByTestId('annual-focus-section')
        .textContent?.match(new RegExp(`12 lưu nguyệt năm ${customTargetYear}`, 'gi')) ?? [];
    expect(annualMatches).toHaveLength(1);
    const toggleBtn = within(toggleBar).getByTestId('toggle-all-months-btn');
    expect(toggleBtn.className).toContain('ml-auto');
    expect(toggleBtn.className).toContain('w-auto');
    expect(toggleBtn.className).not.toContain('w-full');
    expect(toggleBtn.className).toContain('min-h-[44px]');
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/Tháng 12 ÂL/i)).toBeTruthy();

    // Astronomy strip renders siloLabelVi as hairline inline metadata (no pill box)
    const astroStrip = screen.getByTestId('overview-astronomy-strip');
    expect(astroStrip.textContent).toContain(bundle.activeSheet.siloLabelVi);
    const siloEl = within(astroStrip).getByText(bundle.activeSheet.siloLabelVi);
    expect(siloEl.className).not.toContain('bg-[');

    // Quick year pills satisfy >=44px touch target floor
    const pillCustomYear = screen.getByTestId(`annual-year-pill-${customTargetYear}`);
    expect(pillCustomYear.className).toContain('min-h-[44px]');
  });

  it('ExpertOverviewTab (plain mode): renders zero sparkles in annual focus & hero, non-duplicated 12 Lưu Nguyệt anchor, and compact toggle', () => {
    const bundle = createMockBundle();
    const report2026 = createPolishReport(2026);

    const { container } = render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report2026}
        readingMode="plain"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    expect(container.textContent).not.toContain('✨');
    expect(screen.getByTestId('annual-focus-section').querySelector('.lucide-sparkles')).toBeNull();
    expect(screen.getByTestId('overview-hero-section').querySelector('.lucide-sparkles')).toBeNull();
    expect(screen.queryByText(/Mở miễn phí đủ 12\/12 tháng/i)).toBeNull();
    const plainEditorialMeta = screen.getByTestId('annual-editorial-meta');
    expect(plainEditorialMeta.textContent).toContain('Bính Ngọ · 21 tuổi Âm');
    expect(plainEditorialMeta.textContent).not.toMatch(/12 lưu nguyệt năm/i);
    const plainToggleBar = screen.getByTestId('annual-months-toggle-bar');
    expect(plainToggleBar.className).toContain('justify-between');
    expect(plainToggleBar.className).toContain('border-t');
    expect(within(plainToggleBar).getByTestId('annual-months-toggle-header').textContent).toBe(
      '12 Lưu Nguyệt năm 2026 · Điểm nhấn theo tháng',
    );
    const plainAnnualMatches =
      screen.getByTestId('annual-focus-section').textContent?.match(/12 lưu nguyệt năm 2026/gi) ?? [];
    expect(plainAnnualMatches).toHaveLength(1);
    expect(screen.getByTestId('toggle-all-months-btn').className).toContain('w-auto');
    expect(screen.getByTestId('toggle-all-months-btn').className).toContain('min-h-[44px]');
  });
});
