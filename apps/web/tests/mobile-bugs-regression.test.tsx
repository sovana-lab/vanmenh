import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { sacredAudio } from '../src/lib/sacredAudio';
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
    vi.restoreAllMocks();
    document.body.style.overflow = '';
  });

  it('provides LazyMotion domAnimation inside App itself so tapping "Xem chi tiết Cung ..." visibly animates SelectedPalaceDrawer (not stuck at opacity: 0) and locks/restores body scroll', async () => {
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

    const hashUrl = serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: mapExpertTabToRealm('la-so') });
    window.history.replaceState(null, '', new URL(hashUrl).hash);

    // Mount App DIRECTLY with NO external <LazyMotion> wrapper (matches main.tsx in production!)
    render(<App />);

    const laSoTab = await screen.findByRole('tab', { name: /Lá Số 12 Cung/i });
    fireEvent.click(laSoTab);

    const inspectButtons = await screen.findAllByRole('button', { name: /Xem chi tiết Cung/i }, { timeout: 10_000 });
    expect(inspectButtons.length).toBeGreaterThan(0);

    fireEvent.click(inspectButtons[0]!);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeTruthy();

    // Wait for framer-motion/motion animation to actually run (without LazyMotion features, opacity stays stuck at "0" forever!)
    const backdrop = dialog.parentElement as HTMLElement;
    await waitFor(
      () => {
        expect(backdrop.style.opacity).not.toBe('0');
        expect(dialog.style.opacity).not.toBe('0');
      },
      { timeout: 1500 },
    );

    // Body scroll must be locked while drawer is open and restored on close
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: /Đóng ngăn giải nghĩa cung/i }));
    await waitFor(
      () => {
        expect(screen.queryByRole('dialog')).toBeNull();
      },
      { timeout: 3000 },
    );
    expect(document.body.style.overflow).toBe('');
  }, 15_000);

  it('exposes a 1-tap VietQR donate trigger directly on App that opens the MB Bank QR modal and closes cleanly', async () => {
    render(<App />);

    const triggers = screen.getAllByTestId('donate-trigger');
    expect(triggers.length).toBeGreaterThanOrEqual(1);

    fireEvent.click(triggers[0]!);

    const dialog = await screen.findByRole('dialog');
    const qrImg = dialog.querySelector('img[src="/donate/mb-vietqr.jpg"]');
    expect(qrImg).toBeTruthy();
    expect(dialog.textContent).toContain('0834310806');
    expect(dialog.textContent).toContain('NGUYEN THANH THE');

    await waitFor(
      () => {
        expect(dialog.style.opacity).not.toBe('0');
      },
      { timeout: 1500 },
    );
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: /Đóng cửa sổ ủng hộ/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(document.body.style.overflow).toBe('');
  });

  it('opens SelectedPalaceDrawer immediately when inspecting a palace from Tab 1 (Bắt Mạch)', async () => {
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
    window.history.replaceState(null, '', new URL(hashUrl).hash);

    render(<App />);

    const expectedPalaceName = bundle.activeSheet.palacesByBranch[5]!.palaceName;
    const tuHuyetBtn = await screen.findByRole('button', {
      name: new RegExp(`Soi cung ${expectedPalaceName}`, 'i'),
    });
    fireEvent.click(tuHuyetBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain(`Cung ${expectedPalaceName}`);
  }, 15_000);

  it('renders the header audio toggle ([data-sacred-audio-toggle="true"]) and wires sacredAudio.toggle()', () => {
    const toggleSpy = vi.spyOn(sacredAudio, 'toggle').mockImplementation(() => true);
    render(<App />);

    const audioBtn = screen.getByTestId('global-audio-toggle');
    expect(audioBtn.getAttribute('data-sacred-audio-toggle')).toBe('true');
    expect(audioBtn.getAttribute('aria-label')).toContain('Âm thanh');

    fireEvent.click(audioBtn);
    expect(toggleSpy).toHaveBeenCalledTimes(1);
  });

  it('uses wide .vm-workspace-column for 2-column Step 1 landing and widens desktop shell containers in theme.css', () => {
    const { container } = render(<App />);
    const workspaceWrap = container.querySelector('.vm-workspace-column');
    expect(workspaceWrap).toBeTruthy();
    expect(workspaceWrap!.querySelector('#vm-fullname')).toBeTruthy();

    const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8');
    expect(css).toContain('.vm-workspace-column');
    expect(css).toMatch(/\.vm-clean-header-inner\s*\{[^}]*max-width:\s*1240px/s);
    expect(css).toMatch(/\.vm-main-container\s*\{[^}]*max-width:\s*1240px/s);
  });

  it('exposes international Ko-fi support link in DonateSection modal and /skill.md link in App footer', async () => {
    render(<App />);

    const skillLink = screen.getByRole('link', { name: /API cho AI Agents/i });
    expect(skillLink.getAttribute('href')).toBe('/skill.md');
    expect(skillLink.getAttribute('target')).toBe('_blank');

    fireEvent.click(screen.getAllByTestId('donate-trigger')[0]!);
    const dialog = await screen.findByRole('dialog');
    const kofiLink = dialog.querySelector('a[href="https://ko-fi.com/vanmenhtuvi"]');
    expect(kofiLink).toBeTruthy();
    expect(kofiLink!.getAttribute('target')).toBe('_blank');
    expect(kofiLink!.getAttribute('rel')).toContain('noopener');
  });
});
