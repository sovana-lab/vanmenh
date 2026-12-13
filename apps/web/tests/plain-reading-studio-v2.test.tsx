import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildPlainReadingModel,
  PlainReadingView,
  translateToPlainVi,
} from '../src/components/plain-reading';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { StudioShell } from '../src/components/studio/StudioShell';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

afterEach(cleanup);

const MOCK_BUNDLE = createMockBundle('saigon-1968');
const createDemoBirthProfile = () => ({ ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true });

describe('Studio v2 — Plain-Vietnamese Translator & 2-Tier Architecture', () => {
  it('translates raw Hán-Việt astrology jargon into everyday Vietnamese', () => {
    const translated = translateToPlainVi(
      'Cách cục Phủ Tướng Triều Viên, Cục (Kim tứ cục) hỗ Bản Mệnh (Tuyền Trung Thủy), lưu ý Hóa Kỵ xung Thiên Di.',
    );
    expect(translated).not.toMatch(/Phủ Tướng Triều Viên/i);
    expect(translated).not.toMatch(/Kim tứ cục/i);
    expect(translated).not.toMatch(/Hóa Kỵ xung Thiên Di/i);
    expect(translated.length).toBeGreaterThan(30);
  });

  it('builds a complete 4-block PlainReadingModel from computed bundle', () => {
    const profile = createDemoBirthProfile();
    const model = buildPlainReadingModel(MOCK_BUNDLE, profile);

    expect(model.heroVerdictVi).toBeTruthy();
    expect(model.keyTakeawaysVi).toHaveLength(3);
    expect(model.primaryFocus.titleVi).toBeTruthy();
    expect(model.lifeCards.map((c) => c.id)).toEqual([
      'su-nghiep',
      'tien-bac',
      'tinh-cam',
      'suc-khoe',
    ]);
    expect(model.overallScholarlyBasis.cucMenhRawVi).toBeTruthy();
  });

  it('renders Tier 1 PlainReadingView with hidden scholarly basis until expanded and opens LifeCardSheet', () => {
    const profile = createDemoBirthProfile();
    const onOpenBoard = vi.fn();

    render(
      <PlainReadingView
        profile={profile}
        bundle={MOCK_BUNDLE}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={onOpenBoard}
        onOpenQa={vi.fn()}
        onOpenHandbook={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenHopBan={vi.fn()}
        onOpenTrachNhat={vi.fn()}
        onOpenRectification={vi.fn()}
        onOpenShare={vi.fn()}
      />,
    );

    expect(screen.getByTestId('plain-hero-verdict')).toBeTruthy();
    expect(screen.getByTestId('plain-primary-focus')).toBeTruthy();
    expect(screen.getByTestId('plain-life-cards-grid')).toBeTruthy();
    expect(screen.queryByTestId('plain-scholarly-content')).toBeNull();

    expect(screen.queryByTestId('plain-scholarly-disclosure')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Xem chi tiết' }));
    fireEvent.click(screen.getByTestId('plain-scholarly-disclosure'));
    expect(screen.getByTestId('plain-scholarly-content')).toBeTruthy();

    fireEvent.click(screen.getByTestId('plain-life-card-su-nghiep'));
    expect(screen.getByTestId('life-card-sheet')).toBeTruthy();
    expect(screen.queryByTestId('life-card-basis-content')).toBeNull();

    fireEvent.click(screen.getByTestId('life-card-basis-toggle'));
    expect(screen.getByTestId('life-card-basis-content')).toBeTruthy();
  });

  it('renders StudioShell with single-row Top Bar, 2-mode switch, and zero left sidebar rail', () => {
    const profile = createDemoBirthProfile();
    const onSelectStudioTier = vi.fn();

    render(
      <StudioShell
        theme="son-mai"
        audioPlaying={false}
        studioTier="plain"
        onSelectStudioTier={onSelectStudioTier}
        activeView="la-so"
        mobileActiveTab="luan-giai"
        profile={profile}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onToggleAudio={vi.fn()}
        onNavigateHome={vi.fn()}
        onSelectView={vi.fn()}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>Workspace Content</div>
      </StudioShell>,
    );

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-switch')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-plain-btn').getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    expect(onSelectStudioTier).toHaveBeenCalledWith('board');
  });

  it('defaults Tier 2 PalaceEditorialSheet to clean stars (105-star toggle OFF) and opens dual-layer sheet', () => {
    render(
      <PalaceEditorialSheet
        profileName="Nguyễn Văn A"
        gender="male"
        sheet={MOCK_BUNDLE.activeSheet}
        temporal={MOCK_BUNDLE.temporal}
        palaceScores={MOCK_BUNDLE.expertReport?.palaceScores}
        studioMode={true}
        hideInternalDrawer={false}
        useVaulDrawerOnMobile={true}
      />,
    );

    const toggle105 = screen.getByTestId('toggle-all-stars-btn');
    expect(toggle105.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('astrolabe-grid').className).toContain('is-clean-stars');

    fireEvent.click(toggle105);
    expect(toggle105.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('astrolabe-grid').className).not.toContain('is-clean-stars');
  });
});

describe('Đọc nhanh trong 30 giây', () => {
  const props = {
    bundle: MOCK_BUNDLE, profile: createDemoBirthProfile(), isInvariantBundle: false,
    feedbackChartContext: null, onOpenBoard: vi.fn(), onOpenAnnual: vi.fn(),
    onOpenQa: vi.fn(), onOpenHandbook: vi.fn(), onOpenBaziLiuyao: vi.fn(),
    onOpenHopBan: vi.fn(), onOpenTrachNhat: vi.fn(), onOpenRectification: vi.fn(), onOpenShare: vi.fn(),
  };
  const words = (s: string) => s.trim().split(/\s+/).length;

  it('keeps all visible copy through the action within 80 words, with distinct points and short cards', () => {
    render(<PlainReadingView {...props} />);
    const quick = screen.getByTestId('plain-quick-read');
    expect(words(quick.textContent ?? '')).toBeLessThanOrEqual(80);
    expect(quick.contains(screen.getByTestId('plain-primary-focus'))).toBe(true);
    const model = buildPlainReadingModel(props.bundle, props.profile);
    const lines = [model.heroVerdictVi, ...model.keyTakeawaysVi, model.primaryFocus.titleVi,
      ...model.lifeCards.map((card) => card.oneLineSummaryVi)];
    expect(new Set(lines).size).toBe(lines.length);
    for (const card of model.lifeCards) expect(words(card.oneLineSummaryVi)).toBeLessThanOrEqual(18);
    expect(lines.join(' ')).not.toMatch(/\/100|Thiên Cơ|Quan Lộc|Nhật Chủ|Điều hậu|tốt nhất|thể trạng/i);
    fireEvent.click(screen.getByRole('button', { name: 'Xem theo năm' }));
    expect(props.onOpenAnnual).toHaveBeenCalledOnce();
  });

  it('bounds every major star independently and keeps each takeaway in a distinct context', () => {
    const stars = ['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ',
      'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân'];
    const readings = stars.map((name) => {
      const bundle = structuredClone(MOCK_BUNDLE);
      for (const palace of bundle.activeSheet.palacesByBranch) {
        for (const star of [...palace.majorStars, ...palace.borrowedMajorStars]) star.name = name;
      }
      const model = buildPlainReadingModel(bundle, props.profile);
      expect(model.keyTakeawaysVi).toHaveLength(3);
      expect(new Set(model.keyTakeawaysVi.map((line) => line.split(' ')[0])).size).toBe(3);
      for (const card of model.lifeCards) expect(words(card.oneLineSummaryVi)).toBeLessThanOrEqual(18);
      return [model.heroVerdictVi, ...model.keyTakeawaysVi, model.primaryFocus.titleVi];
    });
    // Include the heading, three list numerals and action label, even with mixed stars.
    const worst = readings[0]!.map((_, i) => Math.max(...readings.map((row) => words(row[i]!))));
    expect(worst.reduce((total, n) => total + n, 11)).toBeLessThanOrEqual(80);
  });

  it('never substitutes an annual or invented score for the natal score', () => {
    const bundle = structuredClone(MOCK_BUNDLE);
    const palace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Quan Lộc')!;
    const score = { branchIndex: palace.branchIndex, palaceName: palace.palaceName,
      score: 42, annualScore: 91, tierVi: 'Cần Lưu Tâm', summaryVi: 'Quan Lộc, Hóa Kỵ' };
    bundle.expertReport = { palaceScores: [score] } as typeof bundle.expertReport;
    const model = buildPlainReadingModel(bundle, props.profile);
    expect(model.lifeCards[0]?.tone).toBe('mindful');
    expect(model.lifeCards[0]?.scholarlyBasis.scoreLabel).toContain('42/100');
    expect(model.lifeCards[1]?.scholarlyBasis.scoreLabel).toBeUndefined();
    expect(model.lifeCards[0]?.deepParagraphsVi.join(' ')).not.toContain('Hóa Kỵ');
    palace.majorStars = [];
    palace.borrowedMajorStars = [];
    const sparse = buildPlainReadingModel(bundle, props.profile);
    expect(sparse.keyTakeawaysVi).toHaveLength(2);
    expect(sparse.lifeCards[0]?.oneLineSummaryVi).toMatch(/\?$/);
  });

  it('shows only date-based symbols for uncertain time, including when the hour is unmasked', () => {
    render(<PlainReadingView {...props} isInvariantBundle />);
    const summary = screen.getByTestId('plain-three-pillars');
    expect(summary.textContent).toContain('đất');
    expect(summary.textContent).toContain('lửa');
    expect(summary.textContent).not.toMatch(/Tích Lịch|Thực Thần|Mậu Tý|Nhật Chủ|Thiên Cơ|\/100/);
    expect(screen.queryByTestId('plain-life-cards-grid')).toBeNull();
    expect(screen.queryByText('Xem theo năm')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /tìm giờ sinh/i }));
    expect(props.onOpenRectification).toHaveBeenCalledOnce();
  });

  it('avoids inferring missing pillars or presenting a masked chart as complete', () => {
    const bundle = structuredClone(MOCK_BUNDLE);
    bundle.activeSheet.isInvariantMasked = true;
    bundle.bazi.pillars.forEach((pillar) => { pillar.stemElement = '—'; pillar.branchElement = '—'; });
    render(<PlainReadingView {...props} bundle={bundle} />);
    expect(screen.queryByTestId('plain-primary-focus')).toBeNull();
    expect(screen.getByText(/Chưa đủ dữ liệu/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /tìm giờ sinh/i })).toBeTruthy();
  });
});
