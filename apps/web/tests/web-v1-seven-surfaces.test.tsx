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

describe('Web v1 Surface Hygiene — Strictly 7 Core Surfaces', () => {
  it('exposes only core StudioShell controls and hides Audio, Chon Ngay Tot, Hoi Chuyen Gia, Luc Hao, and 6 Chuong Sau', () => {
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
        activeView="la-so"
        mobileActiveTab="luan-giai"
        profile={DEFAULT_BIRTH_PROFILE}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onNavigateHome={vi.fn()}
        onOpenGlossary={vi.fn()}
        onSelectView={vi.fn()}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>workspace</div>
      </StudioShell>,
    );

    // Open Tools dropdown
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    expect(screen.getByText('Bát Tự')).toBeTruthy();
    expect(screen.getByText('Hợp bàn')).toBeTruthy();
    expect(screen.getByText('Khảo giờ sinh')).toBeTruthy();
    expect(screen.queryByText(/Chọn Ngày Tốt/i)).toBeNull();
    expect(screen.queryByText(/Hỏi Chuyên Gia/i)).toBeNull();
    expect(screen.queryByText(/Gieo Quẻ|Lục Hào/i)).toBeNull();
    expect(screen.queryByText(/6 Chương Sâu/i)).toBeNull();

    // Open Utility popover
    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    expect(screen.getByTestId('studio-utility-glossary-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-utility-agents-link')).toBeTruthy();
    expect(screen.queryByText(/Âm thanh tĩnh tâm/i)).toBeNull();
  });

  it('prunes ExtendedToolsTab to Bát Tự, Hợp bàn, Khảo giờ sinh and hides Poster/Share/AI Prompt/Trach Nhat/Expert QA', () => {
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
        savedCount={1}
      />,
    );

    expect(screen.queryByText(/Chọn Ngày Tốt/i)).toBeNull();
    expect(screen.queryByText(/Hỏi Chuyên Gia/i)).toBeNull();
    expect(screen.queryByText(/Lưu Ảnh Lá Số|Poster/i)).toBeNull();
    expect(screen.queryByText(/Chia sẻ liên kết/i)).toBeNull();
    expect(screen.queryByTestId('tools-copy-ai-prompt-btn')).toBeNull();
    expect(screen.getByText(/Hợp Bàn Vợ Chồng/i)).toBeTruthy();
    expect(screen.getByText(/Hồ sơ đã lưu trên máy/i)).toBeTruthy();
  });

  it('decouples BaziLiuyaoPanel on Web so only Tứ Trụ Bát Tự renders without Lục Hào UI', () => {
    const bundle = createMockBundle();
    render(
      <BaziLiuyaoPanel
        bazi={bundle.bazi}
        liuyao={bundle.liuyao}
        hasBirthDate={true}
      />,
    );

    expect(screen.getByTestId('bazi-standalone-panel')).toBeTruthy();
    expect(screen.getByText('Tứ Trụ Bát Tự')).toBeTruthy();
    expect(screen.queryByText(/Gieo Quẻ Chu Dịch|Lục Hào/i)).toBeNull();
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

  it('redirects legacy hidden URLs safely to Luận giải and keeps /en/west route intact', () => {
    const legacySearches = [
      '?tab=chon-ngay',
      '?tab=hoi-chuyen-gia',
      '?tab=gieo-que',
      '?tab=sau-chuong',
      '?tab=chuyen-gia',
      '?realm=chon-ngay',
      '?realm=gieo-que',
      '?tab=cong-cu&sub=chon-ngay',
      '?tab=cong-cu&sub=hoi-chuyen-gia',
    ];
    for (const s of legacySearches) {
      const parsed = parsePrimaryTabAndSubView(s);
      expect(parsed.primaryTab, `Expected ${s} to redirect to Luận giải`).toBe('tong-quan');
      expect(readDestination(s, ''), `Expected destination for ${s} to be plain`).toBe('plain');
    }

    // Core tools still route cleanly
    expect(readDestination('?tab=bat-tu', '')).toBe('bat-tu');
    expect(readDestination('?tab=hop-ban', '')).toBe('hop-ban');
    expect(readDestination('?tab=khao-gio', '')).toBe('khao-gio');
    expect(readDestination('?tab=la-so', '')).toBe('la-so');

    // /en/west lazy route untouched
    expect(resolveRoute('/en/west', '', '').route).toBe('west');
    expect(resolveRoute('/agents', '', '').route).toBe('agents');
  });
});
