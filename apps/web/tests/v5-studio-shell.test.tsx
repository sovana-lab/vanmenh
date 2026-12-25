import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { StudioShell, type StudioWorkspaceView } from '../src/components/studio/StudioShell';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('1024px') ? isDesktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function stubStudioFetch() {
  const bundle = createMockBundle('saigon-1968');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-12-08', shichenBranch: 5 }), { status: 200 });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(bundle), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    }),
  );
}

describe('V5-03 Studio v2 App Shell (Single-Row Top Bar + Mobile 4-Tab Bottom Nav)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/app?demo=1');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders single-row Desktop Top Bar with 2-mode switch, zero left sidebar rail, tools/utility menus, and no mobile nav', () => {
    mockViewport(true);
    stubStudioFetch();

    render(<App />);

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.queryByTestId('studio-mobile-nav')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-switch')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-plain-btn').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('studio-tools-menu-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-utility-menu-btn')).toBeTruthy();
    expect(screen.getAllByTestId('global-theme-toggle')).toHaveLength(1);
  });

  it('renders Mobile top bar and 4-item native Bottom Nav (Dễ hiểu, 12 Cung, Công cụ, Hồ sơ) under <1024px', () => {
    mockViewport(false);
    stubStudioFetch();

    render(<App />);

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    const bottomNav = screen.getByTestId('studio-mobile-nav');
    const tabs = Array.from(bottomNav.querySelectorAll('[role="tab"]'));
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Luận giải',
      '12 Cung',
      'Công cụ',
      'Hồ sơ',
    ]);
    expect(screen.getAllByTestId('global-theme-toggle')).toHaveLength(1);
  });

  it('opens the two-chart comparison inline directly from the secondary tools menu without a popup wall', async () => {
    mockViewport(true);
    stubStudioFetch();
    window.history.replaceState(null, '', '/vi/east#g=male&y=1995&m=1&d=24&loc=Ha+Noi&h=8&min=0&hmode=EXACT_TIME&hs=entered&step=3');
    render(<App />);
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    fireEvent.click(await screen.findByRole('button', { name: /Hợp Bàn 2 Lá Số/i }));
    expect(await screen.findByTestId('hopban-inline-workspace', {}, { timeout: 15000 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Đối Chiếu Độ Hòa Hợp 2 Lá Số/i })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 30000);

  it('opens source checking after the date reading without loading a questionnaire', async () => {
    mockViewport(true); stubStudioFetch();
    window.history.replaceState(null, '', '/vi/east#g=male&y=1995&m=1&d=24&loc=Ha+Noi&step=3&hmode=UNKNOWN');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Đối chiếu giờ sinh/i }, { timeout: 15000 }));
    expect(await screen.findByTestId('hour-source-check')).toBeTruthy();
    expect(screen.queryByText(/Thêm mốc nhớ rõ|Bỏ qua câu hỏi/i)).toBeNull();
    expect(screen.queryByText(/Bước 2 sẽ hỏi/i)).toBeNull();
    expect(vi.mocked(fetch).mock.calls.some(([input]) => String(input).includes('/api/rectification'))).toBe(false);
  }, 30000);
});

describe('StudioShell — Sacred Audio, All 8 Live Tools & Share/Poster Quick Actions', () => {
  const sampleProfile = {
    ...DEMO_PRESETS[0]!.profile,
    fullName: 'Nguyễn Minh',
    hasBirthDate: true,
    hasBirthTime: true,
  };

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function renderStudioShell(overrides: Partial<Parameters<typeof StudioShell>[0]> = {}) {
    const props = {
      theme: 'son-mai' as const,
      audioPlaying: false,
      userElement: 'Mộc' as const,
      activeView: 'la-so' as StudioWorkspaceView,
      mobileActiveTab: 'luan-giai' as const,
      profile: sampleProfile,
      hasCast: true,
      savedProfiles: [],
      onToggleTheme: vi.fn(),
      onToggleAudio: vi.fn(),
      onNavigateHome: vi.fn(),
      onOpenGlossary: vi.fn(),
      onOpenShare: vi.fn(),
      onOpenPoster: vi.fn(),
      onSelectView: vi.fn(),
      onSelectMobileTab: vi.fn(),
      onNewProfile: vi.fn(),
      onOpenSavedModal: vi.fn(),
      onLoadSavedProfile: vi.fn(),
      ...overrides,
    };

    const result = render(
      <StudioShell {...props}>
        <div>Studio Canvas</div>
      </StudioShell>,
    );

    return { ...result, props };
  }

  it('renders SacredAudioPopover in Studio topbar on both desktop and mobile viewports', () => {
    mockViewport(true);
    const { props } = renderStudioShell({ audioPlaying: false, userElement: 'Thổ' });

    const audioTrigger = screen.getByTestId('global-audio-toggle');
    expect(audioTrigger).toBeTruthy();
    expect(audioTrigger.getAttribute('aria-label')).toBe('Nhạc nền & Âm thanh tĩnh thất');
    expect(audioTrigger.style.minHeight).toBe('44px');
    expect(audioTrigger.style.minWidth).toBe('44px');

    fireEvent.click(audioTrigger);
    expect(props.onToggleAudio).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('sacred-audio-popover')).toBeTruthy();

    cleanup();
    mockViewport(false);
    renderStudioShell({ audioPlaying: true, userElement: 'Thủy' });
    const mobileAudioTrigger = screen.getByTestId('global-audio-toggle');
    expect(mobileAudioTrigger).toBeTruthy();
    expect(mobileAudioTrigger.getAttribute('aria-pressed')).toBe('true');
  });

  it('surfaces all 8 live tools in desktop Tools menu and invokes onSelectView(id) on click', () => {
    mockViewport(true);
    const expectedTools: ReadonlyArray<{ id: StudioWorkspaceView; label: string }> = [
      { id: 'hoi-chuyen-gia', label: 'Hỏi Chuyên Gia' },
      { id: 'tong-quan', label: 'Xem theo năm & 12 Lưu Nguyệt' },
      { id: 'bat-tu', label: 'Bát Tự (Tứ Trụ)' },
      { id: 'gieo-que', label: 'Gieo Quẻ Lục Hào' },
      { id: 'chon-ngay', label: 'Chọn Ngày Tốt (Trạch Nhật)' },
      { id: 'hop-ban', label: 'Hợp Bàn 2 Lá Số' },
      { id: 'khao-gio', label: 'Khảo Giờ Sinh' },
      { id: 'agents', label: 'AI Agents / MCP' },
    ];

    const { props } = renderStudioShell();

    for (const tool of expectedTools) {
      fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
      const itemBtn = screen.getByTestId(`studio-tool-item-${tool.id}`);
      expect(itemBtn.textContent).toContain(tool.label);
      expect(itemBtn.className).toContain('min-h-[44px]');
      fireEvent.click(itemBtn);
      expect(props.onSelectView).toHaveBeenLastCalledWith(tool.id);
    }

    expect(props.onSelectView).toHaveBeenCalledTimes(expectedTools.length);
  });

  it('surfaces all 8 live tools in mobile Công cụ popover with 44px+ targets', () => {
    mockViewport(false);
    const { props } = renderStudioShell({ mobileActiveTab: 'luan-giai' });

    const mobileToolsTab = screen.getByRole('tab', { name: 'Công cụ' });
    fireEvent.click(mobileToolsTab);

    for (const id of [
      'hoi-chuyen-gia',
      'tong-quan',
      'bat-tu',
      'gieo-que',
      'chon-ngay',
      'hop-ban',
      'khao-gio',
      'agents',
    ] as const) {
      const btn = screen.getByTestId(`studio-tool-item-${id}`);
      expect(btn.className).toContain('min-h-[44px]');
    }

    fireEvent.click(screen.getByTestId('studio-tool-item-gieo-que'));
    expect(props.onSelectView).toHaveBeenCalledWith('gieo-que');
  });

  it('shows Chia sẻ lá số and Tải Poster PNG in utility menu only when hasCast is true and callbacks are provided', () => {
    mockViewport(true);
    const { props } = renderStudioShell({ hasCast: true });

    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    const shareBtn = screen.getByTestId('studio-utility-share-btn');
    const posterBtn = screen.getByTestId('studio-utility-poster-btn');
    expect(shareBtn.textContent).toContain('Chia sẻ lá số');
    expect(posterBtn.textContent).toContain('Tải Poster PNG');
    expect(shareBtn.className).toContain('min-h-[44px]');
    expect(posterBtn.className).toContain('min-h-[44px]');

    fireEvent.click(shareBtn);
    expect(props.onOpenShare).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    fireEvent.click(screen.getByTestId('studio-utility-poster-btn'));
    expect(props.onOpenPoster).toHaveBeenCalledTimes(1);

    // When hasCast is false, Share and Poster actions must stay hidden
    cleanup();
    renderStudioShell({ hasCast: false });
    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    expect(screen.queryByTestId('studio-utility-share-btn')).toBeNull();
    expect(screen.queryByTestId('studio-utility-poster-btn')).toBeNull();

    // When callbacks are omitted, Share and Poster actions must stay hidden
    cleanup();
    renderStudioShell({ hasCast: true, onOpenShare: undefined, onOpenPoster: undefined });
    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    expect(screen.queryByTestId('studio-utility-share-btn')).toBeNull();
    expect(screen.queryByTestId('studio-utility-poster-btn')).toBeNull();
  });
});
