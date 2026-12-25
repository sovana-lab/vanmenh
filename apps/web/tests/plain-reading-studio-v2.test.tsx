import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { StudioShell } from '../src/components/studio/StudioShell';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

afterEach(cleanup);

const MOCK_BUNDLE = createMockBundle('saigon-1968');
const createDemoBirthProfile = () => ({
  ...DEMO_PRESETS[0]!.profile,
  hasBirthDate: true,
  hasBirthTime: true,
});

describe('Studio v2 — Style A Thin Renderer & 2-Tier Architecture', () => {
  it('renders 6 continuous Style A chapters from server readingDocument with <= 6 provenance drawers and cultural scope note on Tat Ach', () => {
    const profile = createDemoBirthProfile();
    const { container } = render(
      <PlainReadingView
        profile={profile}
        bundle={MOCK_BUNDLE}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    expect(screen.getByTestId('plain-hero-verdict').textContent).toContain(
      MOCK_BUNDLE.readingDocument!.hero.headlineVi,
    );
    expect(container.querySelectorAll('[data-testid^="chapter-provenance-"]')).toHaveLength(6);
    expect(screen.getByTestId('continuous-chapter-tat-ach').textContent).toMatch(
      /không dùng để chẩn đoán/i,
    );
    expect(screen.getByTestId('plain-methodology-footer')).toBeTruthy();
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
    expect(screen.getByTestId('studio-tier-plain-btn').textContent).toContain('Luận giải');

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
        readingDocument={MOCK_BUNDLE.readingDocument}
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

  it('exposes quick navigation to Toàn bàn 12 cung and Bát Tự without hidden v1 legacy buttons', () => {
    const onOpenBoard = vi.fn();
    const onOpenBaziLiuyao = vi.fn();
    render(
      <PlainReadingView
        profile={createDemoBirthProfile()}
        bundle={MOCK_BUNDLE}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={onOpenBoard}
        onOpenBaziLiuyao={onOpenBaziLiuyao}
        onOpenRectification={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', {
        name: /Xem theo năm|Chia sẻ|Trạch Nhật|Lục Hào|Đọc 6 Chương/i,
      }),
    ).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Xem Bát Tự' }));
    expect(onOpenBaziLiuyao).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Mở Toàn bàn 12 cung' }));
    expect(onOpenBoard).toHaveBeenCalledOnce();
  });
});
