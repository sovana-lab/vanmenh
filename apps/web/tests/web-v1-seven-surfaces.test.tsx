/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { ExtendedToolsTab } from '../src/components/expert/ExtendedToolsTab';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { StudioShell } from '../src/components/studio/StudioShell';
import { readDestination } from '../src/east/studioDestination';
import { resolveRoute } from '../src/lib/router';
import {
  createBlankBirthProfile,
  parsePrimaryTabAndSubView,
  type BirthProfileState,
} from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

const DEFAULT_BIRTH_PROFILE: BirthProfileState = {
  ...createBlankBirthProfile(),
  fullName: 'Nguyễn Minh',
  hasBirthDate: true,
  hasBirthTime: true,
  hourCertaintyMode: 'EXACT_TIME',
  year: 1968,
  month: 5,
  day: 15,
  hour: 1,
  minute: 15,
};

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('Studio Live Tools Surface Contract', () => {
  it('exposes all 8 live tools, SacredAudioPopover, and utility actions in StudioShell while keeping 6 Chương Sâu absent', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('min-width: 1024px'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(
      <StudioShell
        theme="son-mai"
        audioPlaying={false}
        onToggleAudio={vi.fn()}
        activeView="la-so"
        mobileActiveTab="luan-giai"
        profile={DEFAULT_BIRTH_PROFILE}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onNavigateHome={vi.fn()}
        onOpenGlossary={vi.fn()}
        onOpenShare={vi.fn()}
        onOpenPoster={vi.fn()}
        onSelectView={vi.fn()}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>workspace</div>
      </StudioShell>,
    );

    // SacredAudioPopover is present in StudioShell topbar
    expect(screen.getByTestId('global-audio-toggle')).toBeTruthy();

    // Open Tools dropdown — all 8 live tools appear; 6 Chương Sâu stays absent
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    expect(screen.getByText('Hỏi Chuyên Gia')).toBeTruthy();
    expect(screen.getByText('Xem theo năm & 12 Lưu Nguyệt')).toBeTruthy();
    expect(screen.getByText('Bát Tự (Tứ Trụ)')).toBeTruthy();
    expect(screen.getByText('Gieo Quẻ Lục Hào')).toBeTruthy();
    expect(screen.getByText('Chọn Ngày Tốt (Trạch Nhật)')).toBeTruthy();
    expect(screen.getByText('Hợp Bàn 2 Lá Số')).toBeTruthy();
    expect(screen.getByText('Khảo Giờ Sinh')).toBeTruthy();
    expect(screen.getByText('AI Agents / MCP')).toBeTruthy();
    expect(screen.queryByText(/6 Chương Sâu/i)).toBeNull();

    // Open Utility popover (Share, Poster, Glossary live here; duplicate AI Agents link removed since it lives in Công cụ)
    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    expect(screen.getByTestId('studio-utility-glossary-btn')).toBeTruthy();
    expect(screen.queryByTestId('studio-utility-agents-link')).toBeNull();
    expect(screen.getByTestId('studio-utility-share-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-utility-poster-btn')).toBeTruthy();
  });

  it('exposes ExtendedToolsTab subtabs and renders full-page inline HopBanWorkspace in hop-ban without duplicate Share/Poster box', async () => {
    const bundle = createMockBundle();
    render(
      <ExtendedToolsTab
        initialSubTab="hop-ban"
        profile={DEFAULT_BIRTH_PROFILE}
        bundle={bundle}
        rectification={null}
        rectError={null}
        userAge={30}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedToReading={vi.fn()}
        onOpenHopBan={vi.fn()}
        onOpenSavedProfiles={vi.fn()}
        onOpenPoster={vi.fn()}
        onOpenShare={vi.fn()}
        onCopyShareUrl={vi.fn()}
        onCopyAiPrompt={vi.fn()}
        savedCount={1}
      />,
    );

    expect(screen.getByRole('tab', { name: /Hỏi Chuyên Gia/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Bát Tự & Gieo Quẻ/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Chọn Ngày Tốt/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Hợp Bàn/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Khảo Giờ Sinh/i })).toBeTruthy();
    expect(await screen.findByTestId('hopban-inline-workspace')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Đối Chiếu Độ Hòa Hợp 2 Lá Số/i })).toBeTruthy();
    expect(screen.getByTestId('run-hopban-btn')).toBeTruthy();
    expect(screen.queryByText(/Lưu Ảnh Lá Số Rõ Nét/i)).toBeNull();
    expect(screen.queryByText(/Chia sẻ liên kết riêng tư/i)).toBeNull();
    expect(screen.queryByTestId('tools-copy-ai-prompt-btn')).toBeNull();
  });

  it('renders both Tứ Trụ Bát Tự and Gieo Quẻ Lục Hào in BaziLiuyaoPanel while preserving mode="bazi-only"', () => {
    const bundle = createMockBundle();
    render(
      <BaziLiuyaoPanel
        bazi={bundle.bazi}
        liuyao={bundle.liuyao}
        hasBirthDate={true}
        mode="realm5"
      />,
    );

    expect(screen.getByTestId('bazi-liuyao-panel')).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Tứ Trụ Bát Tự/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Gieo Quẻ Lục Hào/i })).toBeTruthy();
    cleanup();

    render(
      <BaziLiuyaoPanel
        bazi={bundle.bazi}
        liuyao={bundle.liuyao}
        hasBirthDate={true}
        mode="bazi-only"
      />,
    );
    expect(screen.getByTestId('bazi-standalone-panel')).toBeTruthy();
    expect(screen.getByText('Tứ Trụ Bát Tự')).toBeTruthy();
  });

  it('hides Poster PNG, Share link, Copy AI Prompt, and public X-Ray on PalaceEditorialSheet while keeping In A4 and ?xray=1 dev gate', () => {
    const bundle = createMockBundle();
    render(
      <PalaceEditorialSheet
        sheet={bundle.activeSheet}
        temporal={bundle.temporal}
        readingDocument={bundle.readingDocument}
        studioMode={true}
        onPrint={vi.fn()}
        onOpenPoster={vi.fn()}
        onOpenShare={vi.fn()}
        onCopyAiPrompt={vi.fn()}
        onOpenXRay={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('toolbar-poster-btn')).toBeNull();
    expect(screen.queryByTestId('toolbar-share-btn')).toBeNull();
    expect(screen.queryByTestId('chart-bar-copy-ai-btn')).toBeNull();

    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    expect(screen.getByTestId('toolbar-print-btn')).toBeTruthy();
    expect(screen.queryByTestId('toolbar-xray-btn')).toBeNull();
    cleanup();

    // ?xray=1 unlocks dev X-Ray button
    window.history.replaceState(null, '', '/vi/east?xray=1');
    render(
      <PalaceEditorialSheet
        sheet={bundle.activeSheet}
        temporal={bundle.temporal}
        readingDocument={bundle.readingDocument}
        studioMode={true}
        onPrint={vi.fn()}
        onOpenXRay={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    expect(screen.getByTestId('toolbar-xray-btn')).toBeTruthy();
  });

  it('resolves live tool URLs cleanly, keeps legacy sau-chuong/chuyen-gia on plain, and preserves /en/west and /agents', () => {
    const liveCases: ReadonlyArray<{
      search: string;
      expectedToolSubTab: string;
      expectedDestination: string;
    }> = [
      { search: '?tab=chon-ngay', expectedToolSubTab: 'chon-ngay', expectedDestination: 'chon-ngay' },
      { search: '?tab=hoi-chuyen-gia', expectedToolSubTab: 'hoi-chuyen-gia', expectedDestination: 'hoi-chuyen-gia' },
      { search: '?tab=gieo-que', expectedToolSubTab: 'bazi-liuyao', expectedDestination: 'gieo-que' },
      { search: '?realm=chon-ngay', expectedToolSubTab: 'chon-ngay', expectedDestination: 'chon-ngay' },
      { search: '?realm=gieo-que', expectedToolSubTab: 'bazi-liuyao', expectedDestination: 'gieo-que' },
      { search: '?tab=cong-cu&sub=chon-ngay', expectedToolSubTab: 'chon-ngay', expectedDestination: 'chon-ngay' },
      { search: '?tab=cong-cu&sub=hoi-chuyen-gia', expectedToolSubTab: 'hoi-chuyen-gia', expectedDestination: 'hoi-chuyen-gia' },
    ];
    for (const { search, expectedToolSubTab, expectedDestination } of liveCases) {
      const parsed = parsePrimaryTabAndSubView(search);
      expect(parsed.primaryTab, `Expected ${search} primaryTab to be cong-cu`).toBe('cong-cu');
      expect(parsed.toolSubTab, `Expected ${search} toolSubTab`).toBe(expectedToolSubTab);
      expect(readDestination(search, ''), `Expected destination for ${search}`).toBe(expectedDestination);
    }

    // Legacy 6-chapter / chuyen-gia URLs still redirect safely to plain
    expect(readDestination('?tab=sau-chuong', '')).toBe('plain');
    expect(readDestination('?tab=chuyen-gia', '')).toBe('plain');

    // Core tools & overview route cleanly
    expect(readDestination('?tab=tong-quan', '')).toBe('tong-quan');
    expect(readDestination('?tab=bat-tu', '')).toBe('bat-tu');
    expect(readDestination('?tab=hop-ban', '')).toBe('hop-ban');
    expect(readDestination('?tab=khao-gio', '')).toBe('khao-gio');
    expect(readDestination('?tab=la-so', '')).toBe('la-so');

    // /en/west and /agents routes untouched
    expect(resolveRoute('/en/west', '', '').route).toBe('west');
    expect(resolveRoute('/agents', '', '').route).toBe('agents');
  });
});
