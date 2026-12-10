import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  buildPlainReadingModel,
  PlainReadingView,
  translateToPlainVi,
} from '../src/components/plain-reading';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { StudioShell } from '../src/components/studio/StudioShell';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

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
