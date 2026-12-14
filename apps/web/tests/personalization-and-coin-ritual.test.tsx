import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { LiuyaoCoinRitual3D } from '../src/components/LiuyaoCoinRitual3D';
import { LandingPage } from '../src/components/studio/LandingPage';
import { ReadingPrefsPopover } from '../src/components/studio/ReadingPrefsPopover';
import {
  applyReadingPrefsToDocument,
  DEFAULT_READING_PREFS,
  READING_PREFS_STORAGE_KEY,
  readStoredReadingPrefs,
  type ReadingPrefs,
} from '../src/lib/readingPrefs';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

function buildSampleExpertReport(): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 30,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Vững vàng chuyên môn',
      oneMinuteVerdictVi: 'Nền tảng ổn định, hậu vận sáng dần từ sau tuổi 30.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đại hạn hiện tại 24–33 tuổi.',
      tuHuyetAlert: {
        palaceName: 'Tài Bạch',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 48,
        riskPercent: 52,
        headlineVi: 'Điểm cần lưu tâm nhất: Cung Tài Bạch (Ngọ)',
        plainReasonVi: 'Dễ chi tiêu theo cảm xúc khi áp lực công việc tăng.',
        remedyVi: 'Giữ quỹ dự phòng riêng trước mọi quyết định tài chính.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [
      {
        branchIndex: 6,
        branchVi: 'Ngọ',
        palaceName: 'Tài Bạch',
        score: 48,
        tierVi: 'Cần Lưu Tâm',
        isVoChinhDieu: false,
        effectiveMajorStars: ['Thiên Cơ'],
        catStars: [],
        satStars: ['Địa Kiếp'],
        externalSupports: [],
        externalPressures: [],
        tuanTrietFlags: [],
        summaryVi: 'Cần quản lý dòng tiền chặt.',
      },
    ],
    monthlyWave: Array.from({ length: 12 }, (_, idx) => ({
      lunarMonth: idx + 1,
      branchIndex: idx,
      branchVi: 'Dần',
      palaceName: 'Mệnh',
      score: idx === 1 ? 82 : 65,
      tag: idx === 1 ? 'DINH_LOC' : 'BINH',
      sihuaTags: [],
      headlineVi: `Tháng ${idx + 1} ÂL`,
      nenLamVi: ['Giữ nhịp ổn định.'],
      canTranhVi: ['Tránh nóng vội.'],
    })),
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: { topics: [], suggestedQuestions: [] },
  };
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Reading Personalization (Aa), 3D Coin Toss Ritual & Humanistic Touchpoints', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    applyReadingPrefsToDocument(DEFAULT_READING_PREFS, false);
    vi.restoreAllMocks();
  });

  it('applies reading font, size scale, and line spacing, persists to localStorage, and resets cleanly', () => {
    let latest: ReadingPrefs = { ...DEFAULT_READING_PREFS };
    const { rerender } = render(
      <ReadingPrefsPopover
        prefs={latest}
        onChange={(next) => {
          latest = next;
          applyReadingPrefsToDocument(next, true);
          rerender(
            <ReadingPrefsPopover
              prefs={latest}
              onChange={(n) => {
                latest = n;
                applyReadingPrefsToDocument(n, true);
              }}
            />,
          );
        }}
      />,
    );

    fireEvent.click(screen.getByTestId('reading-prefs-trigger'));
    const popover = screen.getByTestId('reading-prefs-popover');
    expect(popover).toBeTruthy();
    // No duplicate motto preview inside the Aa popover
    expect(popover.textContent).not.toContain('Biết mệnh để tu tâm');
    expect(popover.textContent).not.toContain('Hiểu thời để giữ mình');

    fireEvent.click(screen.getByRole('button', { name: 'Thư pháp' }));
    expect(latest.font).toBe('calligraphy');

    rerender(
      <ReadingPrefsPopover
        prefs={latest}
        onChange={(next) => {
          latest = next;
          applyReadingPrefsToDocument(next, true);
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Rất lớn' }));
    expect(latest.size).toBe('xl');

    rerender(
      <ReadingPrefsPopover
        prefs={latest}
        onChange={(next) => {
          latest = next;
          applyReadingPrefsToDocument(next, true);
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Thư giãn' }));
    expect(latest.spacing).toBe('relaxed');

    expect(document.documentElement.dataset.readingFont).toBe('calligraphy');
    expect(document.documentElement.dataset.readingSize).toBe('xl');
    expect(document.documentElement.dataset.readingSpacing).toBe('relaxed');
    expect(document.documentElement.style.getPropertyValue('--vm-reading-font')).toContain(
      'LXGW WenKai TC',
    );
    expect(document.documentElement.style.getPropertyValue('--vm-reading-scale')).toBe('1.24');
    expect(document.documentElement.style.getPropertyValue('--vm-reading-leading')).toBe('1.98');
    expect(readStoredReadingPrefs()).toMatchObject({
      font: 'calligraphy',
      size: 'xl',
      spacing: 'relaxed',
    });
    expect(window.localStorage.getItem(READING_PREFS_STORAGE_KEY)).toContain('calligraphy');

    rerender(
      <ReadingPrefsPopover
        prefs={latest}
        onChange={(next) => {
          latest = next;
          applyReadingPrefsToDocument(next, true);
        }}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-prefs-reset'));
    expect(latest).toEqual(DEFAULT_READING_PREFS);
    expect(document.documentElement.dataset.readingFont).toBe('modern');
    expect(document.documentElement.dataset.readingSize).toBe('md');
    expect(document.documentElement.dataset.readingSpacing).toBe('normal');
    expect(document.documentElement.style.getPropertyValue('--vm-reading-scale')).toBe('1');
  });

  it('opens full-screen dark spotlight cinema for 6-line 3D coin tosses, quick cast, and closes cleanly on Escape or close button', () => {
    const onCompleteLines = vi.fn();
    const onCastMaiHoa = vi.fn();

    render(
      <LiuyaoCoinRitual3D
        onCompleteLines={onCompleteLines}
        onCastMaiHoa={onCastMaiHoa}
      />,
    );

    expect(screen.getByTestId('liuyao-mindfulness-prompt').textContent).toContain(
      'tấm gương soi tâm',
    );
    expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();

    // Clicking inline toss opens the dark spotlight cinema overlay and rolls Hào 1
    const tossBtn = screen.getByTestId('coin-ritual-toss-btn');
    expect(tossBtn.textContent).toContain('Gieo Hào 1 / 6');
    fireEvent.click(tossBtn);

    expect(screen.getByTestId('coin-cinema-overlay')).toBeTruthy();
    expect(screen.getByTestId('coin-3d-0')).toBeTruthy();
    expect(screen.getByTestId('coin-3d-1')).toBeTruthy();
    expect(screen.getByTestId('coin-3d-2')).toBeTruthy();

    // Toss remaining 5 lines via coin-cinema-next-btn
    for (let i = 2; i <= 6; i += 1) {
      const nextBtn = screen.getByTestId('coin-cinema-next-btn');
      expect(nextBtn.textContent).toContain(`Tung tiếp Hào ${i} / 6`);
      fireEvent.click(nextBtn);
    }

    expect(onCompleteLines).not.toHaveBeenCalled();

    // Finish button revealed upon 6/6 completion; clicking closes overlay cleanly
    const finishBtn = screen.getByTestId('coin-cinema-finish-btn');
    expect(finishBtn.textContent).toContain('Xem luận giải quẻ');
    fireEvent.click(finishBtn);
    expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();
    expect(onCompleteLines).toHaveBeenCalledTimes(1);
    const sequentialLines = onCompleteLines.mock.calls[0]![0] as number[];
    expect(sequentialLines).toHaveLength(6);
    for (const v of sequentialLines) {
      expect([6, 7, 8, 9]).toContain(v);
    }
    expect(screen.getByTestId('coin-ritual-toss-btn').textContent).toContain(
      'Gieo quẻ mới (Hào 1 / 6)',
    );

    // Quick cast opens overlay and completes 6 lines immediately
    fireEvent.click(screen.getByTestId('coin-ritual-quick-btn'));
    expect(screen.getByTestId('coin-cinema-overlay')).toBeTruthy();
    expect(screen.getByTestId('coin-cinema-finish-btn')).toBeTruthy();
    expect(onCompleteLines).toHaveBeenCalledTimes(1);

    // Escape submits the completed result just once, then closes the dialog.
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();
    expect(onCompleteLines).toHaveBeenCalledTimes(2);
    const quickLines = onCompleteLines.mock.calls[1]![0] as number[];
    expect(quickLines).toHaveLength(6);
    for (const v of quickLines) {
      expect([6, 7, 8, 9]).toContain(v);
    }

    // Re-open and close via close button
    fireEvent.click(screen.getByTestId('coin-ritual-quick-btn'));
    expect(screen.getByTestId('coin-cinema-overlay')).toBeTruthy();
    fireEvent.click(screen.getByTestId('coin-cinema-close-btn'));
    expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();
    expect(onCompleteLines).toHaveBeenCalledTimes(3);

    // Closing an incomplete toss neither submits partial lines nor repeats a cast.
    fireEvent.click(tossBtn);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();
    expect(onCompleteLines).toHaveBeenCalledTimes(3);
  });

  it('renders calligraphic humanistic motto counterweight plaque on LandingPage and personalized self-cultivation card in ExpertOverviewTab', () => {
    render(
      <LandingPage
        profile={createBlankBirthProfile()}
        temporal={null}
        isLunarDivergentVnCn={false}
        hasCast={false}
        onUpdateProfile={() => {}}
        onSelectPreset={() => {}}
        onResetBlank={() => {}}
        onProceedStep2={() => {}}
        onSkipToStep3={() => {}}
        onOpenStudio={() => {}}
        onOpenGieoQue={() => {}}
        onOpenAgents={() => {}}
      />,
    );

    const motto = screen.getByTestId('humanistic-motto');
    expect(motto.className).toContain('vm-motto-plaque');
    expect(motto.textContent).toContain('Biết mệnh để tu tâm');
    expect(motto.textContent).toContain('Hiểu thời để giữ mình');
    expect(motto.querySelectorAll('.vm-motto-shimmer-text').length).toBe(2);

    const bundle = createMockBundle('saigon-1968');
    const sampleReport = buildSampleExpertReport();
    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={sampleReport}
        onInspectPalace={() => {}}
        onGoToHandbook={() => {}}
        onGoToQa={() => {}}
        onGoToRectification={() => {}}
      />,
    );

    const card = screen.getByTestId('self-cultivation-card');
    expect(card.textContent).toContain('MỘT VIỆC SỬA MÌNH · CUNG TÀI BẠCH');
    expect(card.textContent).toContain('Biết mệnh để tu tâm · Hiểu thời để giữ mình');
  });
});
