/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { ReadingGuide } from '../src/components/expert/ReadingGuide';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import {
  formatMonthlyPulseVi,
  formatMonthlyWaveDotLabelVi,
  formatPalaceTwoAxisSummary,
  pulseFromDelta,
  sanitizeLegacyTuViScoreText,
  tierFromScore,
} from '../src/lib/classicalPulseLabels';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type {
  WebExpertChapter,
  WebExpertPalaceScore,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const BRANCH_NAMES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
];

function makeSyntheticProfile() {
  return {
    ...createBlankBirthProfile(),
    fullName: 'Trần Văn Kiểm Thử',
    gender: 'male' as const,
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME' as const,
    hourOrigin: 'entered' as const,
    year: 1992,
    month: 4,
    day: 18,
    hour: 10,
    minute: 15,
    birthLocation: 'Đà Nẵng',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
  };
}

function makeSyntheticPalaceScores(): WebExpertPalaceScore[] {
  return PALACE_NAMES.map((palaceName, idx) => {
    if (palaceName === 'Mệnh') {
      return {
        branchIndex: idx,
        branchVi: BRANCH_NAMES[idx]!,
        palaceName,
        score: 86,
        tierVi: 'Đại Cát',
        annualYear: 2026,
        annualDelta: 6,
        annualScore: 92,
        isVoChinhDieu: false,
        effectiveMajorStars: ['Tử Vi (Miếu)', 'Thiên Phủ (Vượng)'],
        catStars: ['Tả Phụ', 'Hữu Bật'],
        satStars: [],
        externalSupports: ['Hóa Lộc'],
        externalPressures: [],
        tuanTrietFlags: [],
        summaryVi: 'Cung Mệnh vững thế điều phối và tự chủ cao.',
      };
    }
    if (palaceName === 'Quan Lộc') {
      return {
        branchIndex: idx,
        branchVi: BRANCH_NAMES[idx]!,
        palaceName,
        score: 74,
        tierVi: 'Thuận Lợi',
        annualYear: 2026,
        annualDelta: 3,
        annualScore: 77,
        isVoChinhDieu: false,
        effectiveMajorStars: ['Thiên Tướng (Đắc)'],
        catStars: ['Văn Xương'],
        satStars: ['Đà La'],
        externalSupports: [],
        externalPressures: [],
        tuanTrietFlags: [],
        summaryVi: 'Cung Quan Lộc sáng ổn định, thuận xây nền chuyên môn.',
      };
    }
    if (palaceName === 'Tài Bạch') {
      return {
        branchIndex: idx,
        branchVi: BRANCH_NAMES[idx]!,
        palaceName,
        score: 61,
        tierVi: 'Trung Hòa',
        annualYear: 2026,
        annualDelta: -2,
        annualScore: 59,
        isVoChinhDieu: true,
        effectiveMajorStars: ['Thái Âm (Đắc)'],
        catStars: ['Lộc Tồn'],
        satStars: [],
        externalSupports: [],
        externalPressures: ['Hóa Kỵ chiếu'],
        tuanTrietFlags: ['Tuần'],
        summaryVi: 'Cung Tài Bạch linh hoạt nhưng cần kỷ luật thu chi.',
      };
    }
    if (palaceName === 'Phu Thê') {
      return {
        branchIndex: idx,
        branchVi: BRANCH_NAMES[idx]!,
        palaceName,
        score: 43,
        tierVi: 'Báo Động',
        annualYear: 2026,
        annualDelta: -5,
        annualScore: 38,
        isVoChinhDieu: false,
        effectiveMajorStars: ['Tham Lang (Hãm)'],
        catStars: [],
        satStars: ['Kình Dương', 'Hỏa Tinh', 'Địa Không'],
        externalSupports: [],
        externalPressures: ['Hóa Kỵ'],
        tuanTrietFlags: ['Triệt'],
        summaryVi: 'Cung Phu Thê nhiều áp lực sát tinh, cần giữ hòa khí.',
      };
    }
    return {
      branchIndex: idx,
      branchVi: BRANCH_NAMES[idx]!,
      palaceName,
      score: 64,
      tierVi: 'Trung Hòa',
      annualYear: 2026,
      annualDelta: 0,
      annualScore: 64,
      isVoChinhDieu: false,
      effectiveMajorStars: ['Thiên Cơ (Đắc)'],
      catStars: ['Thiên Khôi'],
      satStars: [],
      externalSupports: [],
      externalPressures: [],
      tuanTrietFlags: [],
      summaryVi: `Cung ${palaceName} vận hành ổn định theo nhịp bản mệnh.`,
    };
  });
}

function makeSyntheticReport(): WebExpertReportViewModel {
  const monthScores = [85, 73, 60, 48, 39, 71, 64, 83, 56, 44, 72, 58];
  const monthlyWave = monthScores.map((score, idx) => ({
    lunarMonth: idx + 1,
    branchIndex: idx,
    branchVi: BRANCH_NAMES[idx]!,
    palaceName: PALACE_NAMES[idx]!,
    score,
    tag: (score >= 82 ? 'DINH_LOC' : score <= 42 ? 'DAY_HAN' : score >= 70 ? 'THUAN' : 'BINH') as
      | 'DINH_LOC'
      | 'THUAN'
      | 'BINH'
      | 'DAY_HAN',
    sihuaTags: idx === 0 ? ['Lưu Hóa Lộc'] : [],
    headlineVi: `Tháng ${idx + 1} ÂL · Cung ${PALACE_NAMES[idx]} (${BRANCH_NAMES[idx]})`,
    plainSummaryVi: `Nhịp vận tháng ${idx + 1} ÂL tại mảng ${PALACE_NAMES[idx]}.`,
    expertDetailVi: `Lưu Nguyệt nhập ${PALACE_NAMES[idx]} (${BRANCH_NAMES[idx]}), cần giữ nhịp điều độ.`,
    nenLamVi: [`Ưu tiên việc trọng tâm tháng ${idx + 1}.`],
    canTranhVi: [`Tránh vội vàng tháng ${idx + 1}.`],
  }));

  const chapter6: WebExpertChapter = {
    id: 'van-han',
    number: 6,
    shortTitleVi: 'Vận Hạn',
    titleVi: 'Vận Trình Đại Hạn & Lưu Niên',
    hanSeal: '運',
    palacesLabelVi: 'Đại Hạn · Lưu Niên',
    layer1Practical: {
      bottomLineVi: 'Tài Bạch đạt 72/100 (Thuận Lợi) và Điền Trạch đạt 65/100 (Trung Hòa) — ưu tiên làm chắc.',
      paragraphsVi: [
        'Đại hạn hiện tại đang đi qua cung Quan Lộc (74/100), thuận củng cố năng lực lõi.',
      ],
      highlightsVi: ['Giữ kỷ luật kế hoạch theo quý.'],
      doListVi: ['Rà soát mục tiêu định kỳ.'],
      dontListVi: ['Không dàn trải nhiều hướng.'],
    },
    layer2Evidence: {
      focusPalaces: [],
      matchedPatterns: [],
      classicalCitations: [],
    },
  };

  return {
    schemaVersion: '1.0',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 35,
    headline: {
      archetypeTitleVi: 'Tử Phủ Triều Viên · Vững Nền Bản Mệnh',
      oneMinuteVerdictVi: 'Nền Mệnh vững chắc, thuận phát triển dài hạn theo chuyên môn.',
      cucMenhPlainVi: 'Thủy Nhị Cục · Bố cục ổn định.',
      activeDaiHanSummaryVi: 'Đại hạn 32–41 tuổi tại cung Quan Lộc — thuận mở rộng (74/100).',
      tuHuyetAlert: {
        palaceName: 'Phu Thê',
        branchVi: 'Tuất',
        branchIndex: 10,
        score: 43,
        riskPercent: 57,
        headlineVi: 'Điểm cần lưu tâm tại cung Phu Thê',
        plainReasonVi: 'Cung Phu Thê có sát tinh hội tụ, cần lắng nghe và giảm kỳ vọng cứng nhắc.',
        remedyVi: 'Giữ nhịp trao đổi thẳng thắn và tránh quyết định lúc nóng nảy.',
        sourceVi: 'Tử Vi Đẩu Số Tân Biên',
      },
    },
    sixAspects: [
      {
        id: 'ban-menh',
        titleVi: 'Khí chất cốt lõi',
        subtitleVi: 'Sáng nhất: Mệnh (86/100)',
        plainProseVi: 'Tư duy tổ chức rõ ràng, giữ nguyên tắc ổn định.',
        keyTakeawayVi: 'Điểm tựa sáng: cung Mệnh (86/100).',
        palacesUsed: ['Mệnh', 'Quan Lộc', 'Tài Bạch'],
        starsUsed: ['Tử Vi', 'Thiên Phủ'],
        citations: [],
      },
    ],
    pastYears: [
      {
        year: 2025,
        yearCanChiVi: 'Ất Tỵ',
        nominalAge: 34,
        luuNienPalaceName: 'Quan Lộc',
        luuNienBranchVi: 'Thìn',
        tieuHanPalaceName: 'Tài Bạch',
        activeDaiHanPalaceName: 'Quan Lộc',
        natalScore: 74,
        annualDelta: 4,
        annualScore: 78,
        transitTags: ['Lưu Hóa Lộc'],
        headlineVi: 'Năm 2025 (Ất Tỵ · 34 tuổi)',
        summaryVi: 'Công việc mở thêm đầu việc quan trọng và tăng tính chủ động.',
        checkPromptVi: 'Năm 2025 có dấu mốc mở rộng trách nhiệm không?',
        tone: 'CAT',
      },
      {
        year: 2024,
        yearCanChiVi: 'Giáp Thìn',
        nominalAge: 33,
        luuNienPalaceName: 'Phu Thê',
        luuNienBranchVi: 'Mão',
        tieuHanPalaceName: 'Phu Thê',
        activeDaiHanPalaceName: 'Quan Lộc',
        natalScore: 48,
        annualDelta: -4,
        annualScore: 44,
        transitTags: ['Lưu Hóa Kỵ'],
        headlineVi: 'Năm 2024 (Giáp Thìn · 33 tuổi)',
        summaryVi: 'Nhịp quan hệ và cam kết đòi hỏi nhiều kiên nhẫn hơn.',
        checkPromptVi: 'Năm 2024 có giai đoạn cần điều chỉnh nhịp đồng hành không?',
        tone: 'THU_THACH',
      },
    ],
    palaceScores: makeSyntheticPalaceScores(),
    monthlyWave,
    annualTransitSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 35,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchIndex: 4,
      luuNienBranchVi: 'Thìn',
      tieuHanPalaceName: 'Tài Bạch',
      tieuHanBranchIndex: 8,
      tieuHanBranchVi: 'Thân',
      luuNienSihua: [
        { transform: 'Hóa Lộc', starName: 'Thiên Đồng', palaceName: 'Mệnh', branchIndex: 0, branchVi: 'Tý' },
      ],
      brightestMonths: [{ lunarMonth: 1, palaceName: 'Mệnh', branchVi: 'Tý', score: 85, reasonVi: 'Vượng khí.' }],
      defensiveMonths: [{ lunarMonth: 5, palaceName: 'Quan Lộc', branchVi: 'Thìn', score: 39, reasonVi: 'Áp lực cao.' }],
      plainSummaryVi: 'Năm 2026 thuận giữ nhịp ổn định và mở rộng có chọn lọc.',
      expertSummaryVi: 'Lưu Niên Bính Ngọ nhập Quan Lộc (Thìn), Lưu Hóa Lộc chiếu Mệnh.',
    },
    chapters: [
      { ...chapter6, id: 'ban-menh', number: 1, titleVi: 'Bản Mệnh' },
      { ...chapter6, id: 'su-nghiep', number: 2, titleVi: 'Sự Nghiệp' },
      { ...chapter6, id: 'tai-san', number: 3, titleVi: 'Tài Sản' },
      { ...chapter6, id: 'tinh-duyen', number: 4, titleVi: 'Tình Duyên' },
      { ...chapter6, id: 'suc-khoe', number: 5, titleVi: 'Sức Khỏe' },
      chapter6,
    ],
    daiHanRoadmap: [
      {
        index: 1,
        startAge: 22,
        endAge: 31,
        startYear: 2013,
        endYear: 2022,
        palaceName: 'Điền Trạch',
        branchVi: 'Mão',
        branchIndex: 3,
        score: 62,
        verdictVi: 'Giai đoạn tích lũy nền tảng',
        tone: 'TICH_LUY',
        isCurrent: false,
        summaryVi: 'Từng bước ổn định môi trường sống và nghề nghiệp.',
      },
      {
        index: 2,
        startAge: 32,
        endAge: 41,
        startYear: 2023,
        endYear: 2032,
        palaceName: 'Quan Lộc',
        branchVi: 'Thìn',
        branchIndex: 4,
        score: 84,
        verdictVi: 'Vận bứt phá & khẳng định vị thế',
        tone: 'BUT_PHA',
        isCurrent: true,
        summaryVi: 'Thuận phát triển chiều sâu chuyên môn và đảm nhận vai trò điều phối.',
      },
      {
        index: 3,
        startAge: 42,
        endAge: 51,
        startYear: 2033,
        endYear: 2042,
        palaceName: 'Nô Bộc',
        branchVi: 'Tỵ',
        branchIndex: 5,
        score: 47,
        verdictVi: 'Giai đoạn rà soát cộng tác',
        tone: 'THU_THACH',
        isCurrent: false,
        summaryVi: 'Cần chọn lọc đối tác kỹ lưỡng và giữ biên độ an toàn.',
      },
    ],
    qaPresets: {
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Thìn',
          hintVi: 'Cung Quan Lộc (Thìn): Thiên Tướng (Đắc).',
          defaultQuestionVi: 'Hướng phát triển sự nghiệp năm nay ra sao?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Cung Quan Lộc · Định hướng bước ngoặt sự nghiệp',
          questionVi: 'Năm 2026 nên giữ ổn định hay chuyển hướng sự nghiệp?',
        },
      ],
    },
  };
}

describe('Track SC-3: Classical 2-Axis & Nhịp Vận across Overview, HonestCheck, QA, ReadingGuide & PrintFullDossier', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('derives classical monthly pulse labels, 2-axis Nội lực/Áp lực summaries, and prioritizes explicit backend classicalProfile/pulseLabelVi', () => {
    expect(formatMonthlyPulseVi({ score: 85 })).toBe('Vượng khí');
    expect(formatMonthlyPulseVi({ score: 73 })).toBe('Thuận nhịp');
    expect(formatMonthlyPulseVi({ score: 60 })).toBe('Bình hòa');
    expect(formatMonthlyPulseVi({ score: 45 })).toBe('Chậm lại');
    expect(formatMonthlyPulseVi({ score: 38 })).toBe('Áp lực cao');
    expect(formatMonthlyPulseVi({ score: 40, pulseLabelVi: 'Khởi vận đặc biệt' })).toBe('Khởi vận đặc biệt');

    expect(formatMonthlyWaveDotLabelVi({ tag: 'DINH_LOC', score: 85 })).toBe('Đỉnh Lộc');
    expect(formatMonthlyWaveDotLabelVi({ tag: 'DAY_HAN', score: 39 })).toBe('Đáy Hạn');
    expect(formatMonthlyWaveDotLabelVi({ tag: 'THUAN', score: 73 })).toBe('Thuận nhịp');

    expect(tierFromScore(86)).toBe('Đại Cát');
    expect(tierFromScore(74)).toBe('Thuận Lợi');
    expect(tierFromScore(60)).toBe('Trung Hòa');
    expect(tierFromScore(48)).toBe('Cần Lưu Tâm');
    expect(tierFromScore(38)).toBe('Báo Động');

    expect(pulseFromDelta(6)).toBe('Vượng sắc rõ');
    expect(pulseFromDelta(3)).toBe('Thuận khí');
    expect(pulseFromDelta(1)).toBe('Khởi sắc nhẹ');
    expect(pulseFromDelta(0)).toBe('Bình ổn');
    expect(pulseFromDelta(-1)).toBe('Giữ nhịp chắc');
    expect(pulseFromDelta(-3)).toBe('Cần thủ');
    expect(pulseFromDelta(-6)).toBe('Áp lực cao');

    const scores = makeSyntheticPalaceScores();
    const menh = formatPalaceTwoAxisSummary(scores[0]!);
    expect(menh.strengthVi).toBe('Vững mạnh');
    expect(menh.pressureVi).toBe('Nhẹ');
    expect(menh.annualPulseVi).toBe('Vượng sắc rõ');

    const tai = formatPalaceTwoAxisSummary(scores[8]!); // Vô Chính Diệu
    expect(tai.strengthVi).toBe('Linh hoạt vừa');
    expect(tai.pressureVi).toBe('Vừa phải');
    expect(tai.annualPulseVi).toBe('Cần thủ');

    const phuThe = formatPalaceTwoAxisSummary(scores[10]!); // 3 sát tinh + Hãm + Triệt
    expect(phuThe.strengthVi).toBe('Yếu thế');
    expect(phuThe.pressureVi).toBe('Cao');
    expect(phuThe.annualPulseVi).toBe('Cần thủ');

    // Forward-compatibility with SC-1/SC-2 `classicalProfile`
    const withProfile = {
      ...scores[0]!,
      classicalProfile: {
        strengthVi: 'Miếu Vượng hội Cát',
        pressureVi: 'Hầu như không sát',
        annualPulseVi: 'Lưu Lộc chiếu mạnh',
      },
    } as WebExpertPalaceScore;
    expect(formatPalaceTwoAxisSummary(withProfile)).toEqual({
      strengthVi: 'Miếu Vượng hội Cát',
      pressureVi: 'Hầu như không sát',
      annualPulseVi: 'Lưu Lộc chiếu mạnh',
    });

    expect(
      sanitizeLegacyTuViScoreText(
        'Cung Quan Lộc (Thìn) đạt 78/100 (Thuận Lợi) · Tài Bạch (82/100).',
      ),
    ).toBe('Cung Quan Lộc (Thìn) thuộc bậc Thuận Lợi · Tài Bạch (Đại Cát).');
  });

  it('renders ZERO /100 across ExpertOverviewTab (both plain and expert modes) while showing 12-month SVG wave, classical pulse labels, past years, and 2-axis 12-palace cards', () => {
    const bundle = createMockBundle();
    const report = makeSyntheticReport();
    const onInspect = vi.fn();

    // 1. Expert Mode
    const { container, rerender } = render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        readingMode="expert"
        onInspectPalace={onInspect}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    // Expand all 12 months list and all 12 palaces to verify full DOM coverage
    fireEvent.click(screen.getByTestId('toggle-all-months-btn'));
    fireEvent.click(screen.getByRole('button', { name: /Xem tiếp 8 cung còn lại/i }));

    // Assert ZERO /100 anywhere in textContent, aria-labels, or title attributes
    expect(container.textContent).not.toMatch(/\/100/);
    for (const el of Array.from(container.querySelectorAll('[aria-label], [title]'))) {
      expect(el.getAttribute('aria-label') ?? '').not.toMatch(/\/100/);
      expect(el.getAttribute('title') ?? '').not.toMatch(/\/100/);
    }

    // SVG 12-month wave chart stays interactive with classical pulse labels and zero raw numeric dot text
    const waveBox = screen.getByTestId('annual-monthly-wave-chart');
    const svg = waveBox.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.querySelector('polyline')?.getAttribute('points')).toBeTruthy();
    const dots = Array.from(svg!.querySelectorAll<SVGGElement>('[role="button"]'));
    expect(dots).toHaveLength(12);
    expect(dots[0]!.getAttribute('aria-label')).toBe('Tháng 1 Âm lịch: Vượng khí');
    expect(dots[1]!.getAttribute('aria-label')).toBe('Tháng 2 Âm lịch: Thuận nhịp');
    expect(dots[2]!.getAttribute('aria-label')).toBe('Tháng 3 Âm lịch: Bình hòa');
    expect(dots[3]!.getAttribute('aria-label')).toBe('Tháng 4 Âm lịch: Chậm lại');
    expect(dots[4]!.getAttribute('aria-label')).toBe('Tháng 5 Âm lịch: Áp lực cao');

    const svgTexts = Array.from(svg!.querySelectorAll('text')).map((t) => t.textContent?.trim() ?? '');
    expect(svgTexts.some((txt) => /^\d{2,3}$/.test(txt))).toBe(false);
    expect(svgTexts).toContain('Đỉnh Lộc');
    expect(svgTexts).toContain('Đáy Hạn');

    // Active month card uses classical pulse label
    expect(waveBox.textContent).toContain('Vượng khí · Đỉnh Lộc');

    // Past years use classical framing (`Nền ... · Nhịp năm ...`)
    expect(container.textContent).toContain('Quan Lộc · Nền Thuận Lợi · Nhịp năm Thuận khí');
    expect(container.textContent).toContain('Phu Thê · Nền Cần Lưu Tâm · Nhịp năm Cần thủ');

    // 12-palace overview section shows clean Bậc + 2-axis Nội lực / Áp lực + separated Nhịp năm
    const palacesSection = screen.getByTestId('palace-scores-section');
    expect(palacesSection.querySelector('#scores-heading')?.textContent).toBe(
      'Bức Tranh Mạnh – Yếu Từng Mảng Cuộc Đời',
    );
    expect(palacesSection.textContent).toContain('Nội lực Vững mạnh');
    expect(palacesSection.textContent).toContain('Áp lực Nhẹ');
    expect(palacesSection.textContent).toContain('Nhịp năm 2026: Vượng sắc rõ');
    expect(palacesSection.textContent).toContain('Nội lực Yếu thế');
    expect(palacesSection.textContent).toContain('Áp lực Cao');
    expect(palacesSection.textContent).not.toMatch(/[+-]\d+\s*\(2026\)/);

    // Decorative progressbar preserved for accessibility without /100
    const tracks = Array.from(palacesSection.querySelectorAll('.vm-score-track'));
    expect(tracks.length).toBe(12);
    expect(tracks[0]!.getAttribute('role')).toBe('progressbar');
    expect(tracks[0]!.getAttribute('aria-label')).toContain('Nội lực Vững mạnh');
    expect(tracks[0]!.getAttribute('aria-label')).not.toContain('/100');

    // Clicking a palace card still triggers onInspectPalace
    fireEvent.click(palacesSection.querySelector('button.vm-score-row')!);
    expect(onInspect).toHaveBeenCalledTimes(1);

    // HonestCheckCard in expert mode renders ZERO /100
    const honestCard = screen.getByTestId('honest-check-card');
    expect(honestCard.textContent).not.toMatch(/\/100/);
    expect(honestCard.textContent).toContain('Đại Cát · Vững mạnh');

    // 2. Plain Mode (including expanding 12-palace overview & 12-month list)
    rerender(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        readingMode="plain"
        onInspectPalace={onInspect}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    expect(container.textContent).not.toMatch(/\/100/);
    fireEvent.click(screen.getByRole('button', { name: /Xem bức tranh 12 cung/i }));
    expect(screen.getByTestId('palace-scores-section')).toBeTruthy();
    expect(container.textContent).not.toMatch(/\/100/);
  });

  it('renders ZERO /100 on ReadingGuide (both expert and plain modes) and shows classical Đại Vận tier + verdictVi', () => {
    const bundle = createMockBundle();
    const report = makeSyntheticReport();
    const chapter6 = report.chapters[5]!;

    const { container, rerender } = render(
      <ReadingGuide report={report} bundle={bundle} chapter={chapter6} plain={false} />,
    );

    expect(container.textContent).not.toMatch(/\/100/);
    expect(container.textContent).toContain('Đại Cát · Vận bứt phá & khẳng định vị thế');
    expect(container.textContent).toContain('Trung Hòa · Giai đoạn tích lũy nền tảng');
    expect(container.textContent).toContain('Cần Lưu Tâm · Giai đoạn rà soát cộng tác');

    rerender(<ReadingGuide report={report} bundle={bundle} chapter={chapter6} plain />);
    expect(container.textContent).not.toMatch(/\/100/);
  });

  it('sanitizes legacy /100 score copy cleanly in ExpertQaTab display and clipboard export', async () => {
    const bundle = createMockBundle();
    const report = makeSyntheticReport();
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
            code: 'VM-SC3-QA-01',
            mode: 'FULL',
            topicId: 'cong-danh',
            topicLabelVi: 'Công danh',
            hanSeal: '官',
            questionEchoVi: 'Năm 2026 nên giữ ổn định hay chuyển hướng sự nghiệp?',
            focusYear: 2026,
            stepsTraceVi: ['Xét cung Quan Lộc'],
            verdictVi: 'Quan Lộc (Thìn) đạt 74/100 (Thuận Lợi); thuận phát triển theo chiều sâu.',
            starAnalysisVi: 'Cung Quan Lộc hội Thiên Tướng (Đắc) giúp giữ thế ổn định.',
            timingAnalysisVi: 'Tháng sáng nhất: tháng 1 ÂL (Mệnh, 85/100).',
            cautionAndAdviceVi: 'Giữ kỷ luật tiến độ và tránh dàn trải.',
            evidence: {
              focusPalaces: [],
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
        readingMode="expert"
        onInspectPalace={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Định hướng bước ngoặt sự nghiệp/i }));
    const answerCard = await screen.findByTestId('expert-qa-deterministic-answer');
    expect(answerCard.textContent).not.toMatch(/\/100/);
    expect(answerCard.textContent).toContain('Quan Lộc (Thìn) thuộc bậc Thuận Lợi');
    expect(answerCard.textContent).toContain('tháng 1 ÂL (Mệnh, Đại Cát)');
    expect(container.textContent).not.toMatch(/\/100/);

    await act(async () => {
      fireEvent.click(screen.getByTestId('qa-copy-answer-btn'));
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).not.toMatch(/\/100/);
    expect(writeText.mock.calls[0]?.[0]).toContain('Quan Lộc (Thìn) thuộc bậc Thuận Lợi');
  });

  it('keeps ZERO /100 across PrintFullDossier Tử Vi sections while preserving BaZi % and Numerology convergence', () => {
    const base = createMockBundle('saigon-1968');
    const report = makeSyntheticReport();
    const bundle: WebFullBundle = {
      ...base,
      expertReport: report,
      readingDocument: undefined,
      convergence: {
        alignmentScore: 78,
        headlineVi: 'Độ hội tụ 78/100 · Chủ đạo 3 × Mộc × Tử Vi',
        pillars: {
          tuViVi: 'Tử Phủ vững nền bản mệnh',
          batTuVi: 'Nhật chủ vững, thuận Mộc',
          thanSoHocVi: 'Chủ đạo 3 thiên về diễn đạt',
        },
        sharedThemesVi: ['Ổn định chuyên môn'],
        timingPulseVi: 'Nhịp vận đồng pha.',
        actionableFocusVi: 'Giữ trọng tâm chuyên môn.',
        disclaimerVi: 'Tham khảo tổng hợp đa hệ.',
        isProvisional: false,
      },
    };

    const { container } = render(
      <PrintFullDossier profile={makeSyntheticProfile()} bundle={bundle} />,
    );

    // Page 1 Tử Vi 4x4 chart has ZERO /100
    const chartGrid = container.querySelector('.laso-grid.vm-print-chart-grid');
    expect(chartGrid).toBeTruthy();
    expect(chartGrid!.textContent).not.toMatch(/\/100/);

    // Page 3+ Tử Vi chapters sanitize legacy /100 copy cleanly
    const chapter6El = container.querySelector('#chapter-print-van-han');
    expect(chapter6El).toBeTruthy();
    expect(chapter6El!.textContent).not.toMatch(/\/100/);
    expect(chapter6El!.textContent).toContain('Tài Bạch thuộc bậc Thuận Lợi');
    expect(chapter6El!.textContent).toContain('Điền Trạch thuộc bậc Trung Hòa');

    // Numerology convergence stays preserved
    const numBlock = screen.getByTestId('print-numerology-convergence');
    expect(numBlock.textContent).toContain('Hội tụ 78/100');

    // Static source-guard: zero raw /100 literals in owned Tử Vi UI files
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    for (const rel of [
      '../src/components/expert/ExpertOverviewTab.tsx',
      '../src/components/expert/HonestCheckCard.tsx',
      '../src/components/expert/ReadingGuide.tsx',
      '../src/components/expert/ExpertQaTab.tsx',
    ]) {
      const src = fs.readFileSync(path.resolve(testDir, rel), 'utf8');
      expect(src, `${rel} must not contain raw /100 strings`).not.toMatch(/\/100/);
    }
  });
});
