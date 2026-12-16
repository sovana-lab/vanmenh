import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { SelectedPalaceDrawer } from '../src/components/SelectedPalaceDrawer';
import LiveReadingInspector from '../src/components/studio/LiveReadingInspector';
import { DEMO_PRESETS, mapExpertTabToRealm, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

function createMockBundleWithExpert() {
  const base = createMockBundle();
  const focusPalace = base.activeSheet.palacesByBranch[5]!;
  return {
    ...base,
    expertReport: {
      schemaVersion: 'vanmenh.expert.v1' as const,
      mode: 'FULL' as const,
      targetYear: 2026,
      nominalAge: 21,
      headline: {
        archetypeTitleVi: 'Sát Phá Tham · Bản lĩnh đột phá',
        oneMinuteVerdictVi: 'Lá số thiên về hành động thực tế.',
        cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
        activeDaiHanSummaryVi: 'Đại hạn 14–23 tuổi.',
        tuHuyetAlert: {
          palaceName: focusPalace.palaceName,
          branchVi: focusPalace.branchVi,
          branchIndex: focusPalace.branchIndex,
          score: 48,
          riskPercent: 52,
          headlineVi: `Điểm cần lưu tâm: Cung ${focusPalace.palaceName} (${focusPalace.branchVi})`,
          plainReasonVi: 'Cần chậm lại trước quyết định lớn.',
          remedyVi: 'Giữ giao tiếp rõ ràng.',
          sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
        },
      },
      sixAspects: [],
      pastYears: [],
      palaceScores: base.activeSheet.palacesByBranch.map((p) => ({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        score: p.branchIndex === 5 ? 48 : 74,
        tierVi: p.branchIndex === 5 ? ('Báo Động' as const) : ('Thuận Lợi' as const),
        isVoChinhDieu: p.voChinhDieu,
        effectiveMajorStars: p.majorStars.map((s) => s.name),
        catStars: [],
        satStars: [],
        externalSupports: [],
        externalPressures: [],
        tuanTrietFlags: [],
        summaryVi: `Tóm tắt cung ${p.palaceName}.`,
      })),
      monthlyWave: Array.from({ length: 12 }, (_, idx) => ({
        lunarMonth: idx + 1,
        branchIndex: idx,
        branchVi: base.activeSheet.palacesByBranch[idx]!.branchVi,
        palaceName: base.activeSheet.palacesByBranch[idx]!.palaceName,
        score: 70,
        tag: 'BINH' as const,
        sihuaTags: [],
        headlineVi: `Tháng ${idx + 1} ÂL`,
        nenLamVi: ['Ưu tiên việc trọng tâm.'],
        canTranhVi: ['Tránh nóng vội.'],
      })),
      chapters: [],
      daiHanRoadmap: [],
      qaPresets: { topics: [], suggestedQuestions: [] },
    },
  };
}

describe('Mobile Critical Bug Regression Suite (LazyMotion freeze, VietQR modal, palace drawer, body scroll lock)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.body.style.overflow = '';
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.style.overflow = '';
  });

  it('provides LazyMotion domAnimation inside App and ensures SelectedPalaceDrawer animates visibly & locks/restores body scroll, while mobile /app opens Vaul palace drawer', async () => {
    const bundle = createMockBundleWithExpert();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/chart/bundle')) {
        return new Response(JSON.stringify(bundle), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    // Part A: SelectedPalaceDrawer + LazyMotion animation & body scroll lock/restore
    const onCloseDrawer = vi.fn();
    const firstPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch]!;
    const drawerView = render(
      <LazyMotion features={domAnimation} strict>
        <SelectedPalaceDrawer
          palace={firstPalace}
          sheet={bundle.activeSheet}
          provenanceChips={bundle.allProvenanceChips}
          onClose={onCloseDrawer}
        />
      </LazyMotion>,
    );

    const drawerDialog = await screen.findByRole('dialog');
    const drawerBackdrop = drawerDialog.parentElement as HTMLElement;
    await waitFor(
      () => {
        expect(drawerBackdrop.style.opacity).not.toBe('0');
        expect(drawerDialog.style.opacity).not.toBe('0');
      },
      { timeout: 1500 },
    );
    expect(document.body.style.overflow).toBe('hidden');
    drawerView.unmount();
    expect(document.body.style.overflow).toBe('');

    // Part B: App provides LazyMotion domAnimation itself for interactive modals/drawers on mobile /app
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    const castHash = new URL(
      serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: mapExpertTabToRealm('bat-mach') }),
    ).hash;
    window.history.replaceState(null, '', `/app${castHash}`);
    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 10_000 });
    fireEvent.click(screen.getByRole('tab', { name: '12 Cung' }));

    const grid = await screen.findByTestId('astrolabe-grid', {}, { timeout: 10_000 });
    const firstCell = grid.querySelector<HTMLElement>('.laso-palace[role="button"]');
    expect(firstCell).toBeTruthy();
    fireEvent.click(firstCell!);

    const vaulDrawer = await screen.findByTestId('mobile-palace-vaul-drawer', {}, { timeout: 3000 });
    expect(vaulDrawer).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Đóng ngăn giải nghĩa cung/i }));
    await waitFor(
      () => {
        expect(screen.queryByTestId('mobile-palace-vaul-drawer')).toBeNull();
      },
      { timeout: 3000 },
    );
  }, 15_000);

  it('renders pure MIT open-source author attribution without VietQR or Ko-fi donation prompts', () => {
    const { container } = render(<App />);

    expect(screen.queryByTestId('donate-trigger')).toBeNull();
    expect(container.textContent).toContain('Nguyễn Thanh Thế');
    expect(container.textContent).not.toContain('0834310806');
  });

  it('renders live ExpertOverviewTab for ?tab=tong-quan without mounting hidden LiveReadingInspector', async () => {
    const bundle = createMockBundleWithExpert();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/chart/bundle')) {
        return new Response(JSON.stringify(bundle), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const hashUrl = serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: mapExpertTabToRealm('bat-mach') });
    window.history.replaceState(null, '', '/vi/east?tab=tong-quan' + new URL(hashUrl).hash);
    render(<App />);
    await screen.findByTestId('studio-overview-workspace', {}, { timeout: 10_000 });
    expect(await screen.findByTestId('annual-focus-section', {}, { timeout: 10_000 })).toBeTruthy();

    // Live overview renders without mounting legacy LiveReadingInspector or modal dialogs
    expect(screen.queryByTestId('reading-inspector')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 15_000);

  it('restores SacredAudioPopover audio controls in the landing header', () => {
    render(<App />);
    expect(screen.getByTestId('global-audio-toggle')).toBeTruthy();
  });

  it('uses .vm-sanctuary-page on landing, reveals #vm-fullname on demand, and widens desktop shell containers in app.css', () => {
    const { container } = render(<App />);
    const sanctuaryWrap = container.querySelector('.vm-sanctuary-page');
    expect(sanctuaryWrap).toBeTruthy();
    expect(sanctuaryWrap!.querySelector('#vm-fullname')).toBeNull();

    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    expect(sanctuaryWrap!.querySelector('#vm-fullname')).toBeTruthy();

    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(css).toContain('.vm-workspace-column');
    expect(css).toMatch(/\.vm-clean-header-inner\s*\{[^}]*max-width:\s*1240px/s);
    expect(css).toMatch(/\.vm-main-container\s*\{[^}]*max-width:\s*1240px/s);
  });

  it('exposes /skill.md link and author attribution in App footer without Ko-fi links', () => {
    const { container } = render(<App />);

    const skillLink = container.querySelector('.vm-sanctuary-dev-strip a[href="/skill.md"]')!;
    expect(skillLink.getAttribute('href')).toBe('/skill.md');
    expect(skillLink.getAttribute('target')).toBe('_blank');
    expect(container.querySelector('a[href*="ko-fi.com"]')).toBeNull();
  });

  it('toggles light/dark theme cleanly and ensures son-mai dark CSS overrides :root in app.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    const rootIdx = css.search(/:root,\s*\[data-theme="hoang-giay"\]/);
    const darkIdx = css.indexOf(':root[data-theme="son-mai"]');
    expect(rootIdx).toBeGreaterThan(-1);
    expect(darkIdx).toBeGreaterThan(rootIdx);
    expect(css).not.toContain('109, 18, 0.22);');

    render(<App />);
    const toggle = screen.getByTestId('global-theme-toggle');
    expect(document.documentElement.dataset.theme).toBe('son-mai');
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('son-mai');

    const ghLink = screen.getByTestId('header-github-link');
    expect(ghLink.getAttribute('href')).toBe('https://github.com/sovana-lab');
    const agentsLink = screen.getByTestId('header-agents-link');
    expect(agentsLink.getAttribute('href')).toBe('/agents');
    expect(screen.getByTestId('landing-copy-mcp-btn').textContent).toContain('npx -y sovana-mcp');
  });

  it('defaults mobile Lưới 4×4 button to .is-mobile-overview without .vm-force-grid-mobile overflow at 100% zoom', async () => {
    const bundle = createMockBundleWithExpert();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/chart/bundle')) {
        return new Response(JSON.stringify(bundle), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const castHash = new URL(
      serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: mapExpertTabToRealm('bat-mach') }),
    ).hash;
    window.history.replaceState(null, '', `/app${castHash}`);
    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 10_000 });
    fireEvent.click(screen.getByRole('tab', { name: '12 Cung' }));

    const grid = await screen.findByTestId('astrolabe-grid', {}, { timeout: 10_000 });
    const luoiBtn = screen.getByRole('button', { name: 'Lưới 4×4' });
    fireEvent.click(luoiBtn);

    expect(grid.classList.contains('is-mobile-overview')).toBe(true);
    expect(grid.closest('.laso-sheet-wrap')?.classList.contains('vm-force-grid-mobile')).toBe(false);
  }, 15_000);

  it('prevents BirthProfileForm action footer from wrapping Lập lá số and enforces explicit h-[44px] on all selects', () => {
    const { container } = render(<App />);

    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    const formPanel = screen.getByTestId('landing-inline-form-panel');
    const castBtn = within(formPanel).getByRole('button', { name: /Lập lá số/i });
    expect(castBtn.className).toContain('whitespace-nowrap');
    const castLabel = castBtn.querySelector('span.relative');
    expect(castLabel?.className).toContain('whitespace-nowrap');
    expect(castBtn.parentElement?.className).toContain('flex-col');
    expect(castBtn.parentElement?.className).toContain('sm:flex-row');

    const advBtn = screen.getByRole('button', { name: /Tùy chọn nâng cao/i });
    fireEvent.click(advBtn);

    const selects = Array.from(container.querySelectorAll('select'));
    expect(selects.length).toBeGreaterThanOrEqual(4);
    for (const selectEl of selects) {
      expect(selectEl.className).toContain('h-[44px]');
    }
  });

  it('gives LiveReadingInspector >= 16px horizontal padding (px-4) and ensures .vm-header-action-btn overrides .vm-btn border', () => {
    const bundle = createMockBundleWithExpert();
    const { container } = render(
      <LiveReadingInspector
        profile={DEMO_PRESETS[0]!.profile}
        bundle={bundle}
        selectedBranch={bundle.activeSheet.menhBranch}
        activeTab="tong-quan"
        isFocused={false}
        onChangeTab={() => {}}
        onToggleFocus={() => {}}
        onSelectBranch={() => {}}
        onCopyDossier={() => {}}
        onGoToRectification={() => {}}
        onOpenXRay={() => {}}
      />,
    );

    const inspector = container.querySelector('[data-testid="reading-inspector"]');
    const contentPane = inspector?.querySelector('[role="tabpanel"]')?.parentElement;
    expect(contentPane).toBeTruthy();
    expect(contentPane!.className).toContain('px-4');

    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    const vmBtnIdx = css.indexOf('.vm-btn {');
    const headerActionIdx = css.indexOf('.vm-btn.vm-header-action-btn {');
    expect(vmBtnIdx).toBeGreaterThan(-1);
    expect(headerActionIdx).toBeGreaterThan(vmBtnIdx);
    expect(css).toMatch(/\.vm-btn\.vm-header-action-btn\s*\{[^}]*border-color:\s*transparent/s);
  });

  it('prevents phantom 1995 chart after opening Gieo Quẻ Ngay or /app without a birth date, and keeps certainty tabs 3-col on mobile', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/chart/bundle')) {
        return new Response(JSON.stringify(mockBundle), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    const certGroup = container.querySelector('.vm-certainty-tabs');
    expect(certGroup?.className).toContain('grid-cols-3');
    expect(certGroup?.className).not.toContain('grid-cols-1');

    // Standalone /vi/east?realm=gieo-que opens Gieo Quẻ Lục Hào without disclosing an invented 1995 birth date.
    cleanup();
    window.history.replaceState(null, '', '/vi/east?realm=gieo-que');
    render(<App />);
    await screen.findByLabelText(/Câu hỏi muốn gieo quẻ/i, {}, { timeout: 5000 });
    expect(document.body.textContent).not.toContain('01/01/1995');
    expect(document.body.textContent).not.toContain('Lá Số Cá Nhân');
    expect(screen.queryByTestId('astrolabe-grid')).toBeNull();
    expect(screen.queryByRole('button', { name: /Quay lại lá số/i })).toBeNull();

    // Navigating home MUST render fresh sanctuary without "Chỉnh sửa ngày giờ sinh", and open fresh "Lập Lá Số Mới" on demand
    fireEvent.click(screen.getByRole('link', { name: /Về trang chủ VẬN MỆNH/i }));
    expect(screen.queryByText(/Chỉnh sửa ngày giờ sinh/i)).toBeNull();
    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    expect(within(screen.getByTestId('landing-inline-form-panel')).getByText('Lập Lá Số Mới')).toBeTruthy();
  }, 15_000);
});
