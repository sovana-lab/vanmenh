/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { Suspense, useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AgentsGuidePage } from '../src/components/AgentsGuidePage';
import { AppErrorBoundary } from '../src/components/AppErrorBoundary';
import { ChunkErrorBoundary } from '../src/components/ChunkErrorBoundary';
import { MethodologyPage } from '../src/components/MethodologyPage';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { ExtendedToolsTab } from '../src/components/expert/ExtendedToolsTab';
import { DualLayerPalaceSheet } from '../src/components/palace-editorial/DualLayerPalaceSheet';
import { HanVietGlossaryDrawer } from '../src/components/studio/HanVietGlossaryDrawer';
import { StudioShell } from '../src/components/studio/StudioShell';
import { EastLandingShell } from '../src/east/EastLandingShell';
import { lazyWithRetry } from '../src/lib/lazyWithRetry';
import {
  applyReadingPrefsToDocument,
  DEFAULT_READING_PREFS,
  READING_PREFS_STORAGE_KEY,
  readStoredReadingPrefs,
} from '../src/lib/readingPrefs';
import {
  DEFAULT_SACRED_AUDIO_PREFS,
  readStoredSacredAudioPrefs,
  SACRED_AUDIO_PREFS_KEY,
  writeStoredSacredAudioPrefs,
} from '../src/lib/sacredAudioPrefs';
import {
  getPreferredScrollBehavior,
  prefersReducedMotion,
  scrollWithReducedMotion,
} from '../src/lib/scroll';
import {
  applySacredThemeToDocument,
  hasStoredThemePreference,
  readStoredTheme,
  THEME_STORAGE_KEY,
} from '../src/lib/theme';
import {
  deleteProfileFromStorage,
  loadSavedProfiles,
  normalizeBirthProfile,
  saveProfileToStorage,
} from '../src/lib/urlState';
import {
  applyWorkspacePrefsToDocument,
  DEFAULT_WORKSPACE_PREFS,
  readStoredWorkspacePrefs,
  WORKSPACE_PREFS_STORAGE_KEY,
} from '../src/lib/workspacePrefs';
import type { WebExpertPalaceScore, WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SRC_ROOT = path.resolve(__dirname, '../src');
const WEB_ROOT = path.resolve(__dirname, '..');

function createSyntheticProfile() {
  return normalizeBirthProfile({
    id: 'minh-an-1995',
    fullName: 'Minh An',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 9,
    minute: 30,
    birthLocation: 'Hà Nội',
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
    targetYear: 2026,
  });
}

function createSyntheticPalaceScores(): WebExpertPalaceScore[] {
  const names = [
    'Tật Ách',
    'Tài Bạch',
    'Mệnh',
    'Phụ Mẫu',
    'Phúc Đức',
    'Phu Thê',
    'Nô Bộc',
    'Thiên Di',
    'Điền Trạch',
    'Quan Lộc',
    'Huynh Đệ',
    'Tử Tức',
  ];
  const branches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  return branches.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi,
    palaceName: names[idx]!,
    score: idx === 2 ? 84 : idx === 6 ? 48 : 70,
    tierVi: idx === 2 ? 'Đại Cát' : idx === 6 ? 'Cần Lưu Tâm' : 'Thuận Lợi',
    isVoChinhDieu: idx === 4,
    effectiveMajorStars: ['Tử Vi (Miếu)'],
    catStars: ['Văn Xương'],
    satStars: idx === 6 ? ['Kình Dương'] : [],
    externalSupports: [],
    externalPressures: [],
    tuanTrietFlags: [],
    summaryVi: 'Tổng hợp thế sao thực tế trên lá số.',
    breakdown: {
      majorBase: 68,
      catBonus: 10,
      satPenalty: -4,
      tuanTrietAdj: 0,
      tamPhuongGiapAdj: 6,
      factorsVi: ['Chính tinh đắc địa', 'Tam hợp có cát tinh trợ lực'],
    },
  }));
}

function createSyntheticExpertReport(): WebExpertReportViewModel {
  const palaceScores = createSyntheticPalaceScores();
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 32,
    headline: {
      archetypeTitleVi: 'Tử Vi tọa Mệnh · Khí chất điềm đạm, vững chuyên môn',
      oneMinuteVerdictVi: 'Nền tảng vững vàng, chú ý giữ nhịp ổn định trong nửa đầu năm.',
      cucMenhPlainVi: 'Thổ Ngũ Cục nâng đỡ bản mệnh.',
      activeDaiHanSummaryVi: 'Đại hạn đang mở rộng giao tiếp và công việc.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 48,
        riskPercent: 52,
        headlineVi: 'Điểm cần lưu tâm: Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Giữ ranh giới rõ ràng khi hợp tác tài chính.',
        remedyVi: 'Ưu tiên thỏa thuận văn bản minh bạch.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: [
      {
        id: 'ban-menh',
        titleVi: 'Tính cách & Bản mệnh',
        subtitleVi: 'Mệnh (Dần)',
        plainProseVi: 'Cẩn trọng, có tổ chức và giữ chữ tín.',
        keyTakeawayVi: 'Tập trung thế mạnh điều phối dài hạn.',
        palacesUsed: ['Mệnh'],
        starsUsed: ['Tử Vi'],
        citations: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
            quoteVi: 'Tử Vi miếu vượng thủ Mệnh chủ điềm đạm.',
          },
        ],
      },
    ],
    pastYears: [2024, 2025].map((y) => ({
      year: y,
      yearCanChiVi: `${y}`,
      nominalAge: y - 1995 + 1,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchVi: 'Ngọ',
      tieuHanPalaceName: 'Mệnh',
      activeDaiHanPalaceName: 'Thiên Di',
      transitTags: ['Lưu Niên: Quan Lộc'],
      headlineVi: `Năm ${y} · Củng cố nền tảng`,
      summaryVi: `Dấu ấn công việc và sắp xếp kế hoạch năm ${y}.`,
      checkPromptVi: `Năm ${y} có điểm chuyển quan trọng nào không?`,
      tone: 'TRUNG',
    })),
    palaceScores,
    monthlyWave: Array.from({ length: 12 }, (_, idx) => ({
      lunarMonth: idx + 1,
      branchIndex: idx,
      branchVi: 'Dần',
      palaceName: 'Mệnh',
      score: idx === 1 ? 86 : idx === 2 ? 44 : 68,
      tag: idx === 1 ? 'DINH_LOC' : idx === 2 ? 'DAY_HAN' : 'BINH',
      sihuaTags: ['L.Nguyệt Hóa Lộc'],
      headlineVi: `Tháng ${idx + 1} ÂL · Cung Mệnh`,
      plainSummaryVi: `Nhịp vận trình tháng ${idx + 1} Âm lịch.`,
      expertDetailVi: `Phân tích chi tiết tháng ${idx + 1} Âm lịch.`,
      nenLamVi: ['Ưu tiên việc trọng tâm.'],
      canTranhVi: ['Tránh quyết định vội vàng.'],
    })),
    annualTransitSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 32,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchIndex: 6,
      luuNienBranchVi: 'Ngọ',
      tieuHanPalaceName: 'Thìn',
      tieuHanBranchIndex: 4,
      tieuHanBranchVi: 'Thìn',
      luuNienSihua: [],
      brightestMonths: [{ lunarMonth: 2, palaceName: 'Mệnh', branchVi: 'Dần', score: 86, reasonVi: 'Hội cát tinh.' }],
      defensiveMonths: [{ lunarMonth: 3, palaceName: 'Phụ Mẫu', branchVi: 'Mão', score: 44, reasonVi: 'Cần giữ nhịp.' }],
      plainSummaryVi: 'Năm Bính Ngọ ưu tiên giữ nhịp ổn định và tập trung việc cốt lõi.',
      expertSummaryVi: 'Lưu Niên Quan Lộc hội cát hóa, thuận lợi khi mở rộng có chọn lọc.',
    },
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          hintVi: 'Cung Quan Lộc chủ sự nghiệp.',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Ngọ',
          defaultQuestionVi: 'Hướng công việc năm 2026?',
        },
      ],
      suggestedQuestions: [],
    },
  };
}

function stubMatchMedia(opts: { isDesktop?: boolean; reducedMotion?: boolean } = {}) {
  const { isDesktop = true, reducedMotion = false } = opts;
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => {
      let matches = false;
      if (query.includes('prefers-reduced-motion')) {
        matches = reducedMotion;
      } else if (query.includes('min-width: 1024px')) {
        matches = isDesktop;
      } else if (query.includes('max-width: 767px')) {
        matches = !isDesktop;
      }
      return {
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  );
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssThemeTokens(cssText: string, selectorStart: string): Record<string, string> {
  const startIdx = cssText.indexOf(selectorStart);
  if (startIdx < 0) {
    throw new Error(`Selector block not found in app.css: ${selectorStart}`);
  }
  const openBrace = cssText.indexOf('{', startIdx);
  const closeBrace = cssText.indexOf('}', openBrace);
  const block = cssText.slice(openBrace + 1, closeBrace);
  const rawTokens: Record<string, string> = {};
  const tokenRe = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  for (const match of block.matchAll(tokenRe)) {
    rawTokens[match[1]!] = match[2]!.trim();
  }
  const resolveToken = (val: string, depth = 0): string => {
    if (depth > 4) return val;
    const varMatch = /^var\((--[a-z0-9-]+)\)$/i.exec(val);
    if (varMatch && rawTokens[varMatch[1]!]) {
      return resolveToken(rawTokens[varMatch[1]!], depth + 1);
    }
    return val;
  };
  const resolved: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawTokens)) {
    resolved[k] = resolveToken(v);
  }
  return resolved;
}

describe('Gen-15 A11y, Performance & Resilience Verification Suite', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.body.style.overflow = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-scroll-theme');
    document.documentElement.classList.remove('dark');
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. ChunkErrorBoundary + lazyWithRetry + vite:preloadError offline check
  // -------------------------------------------------------------------------
  describe('1. ChunkErrorBoundary + lazyWithRetry & vite:preloadError resilience', () => {
    it('retries transient lazy import failures automatically once when retries=1', async () => {
      let attempts = 0;
      const LazyAutoRecovered = lazyWithRetry(async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new Error('Transient chunk fetch failure');
        }
        return {
          default: () => <div data-testid="auto-recovered-child">Tải thành công</div>,
        };
      }, 1);

      render(
        <ChunkErrorBoundary>
          <Suspense fallback={<div role="status">Đang tải...</div>}>
            <LazyAutoRecovered />
          </Suspense>
        </ChunkErrorBoundary>,
      );

      expect(await screen.findByTestId('auto-recovered-child')).toBeTruthy();
      expect(attempts).toBe(2);
    });

    it('recovers via ChunkErrorBoundary retry without window.location.reload() while preserving parent state', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const reloadSpy = vi.fn();
      const originalLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...originalLocation, reload: reloadSpy },
      });

      try {
        let attempts = 0;
        const LazyPanel = lazyWithRetry(async () => {
          attempts += 1;
          if (attempts === 1) {
            throw new Error('ChunkLoadError: Loading chunk 42 failed.');
          }
          return {
            default: () => <div data-testid="lazy-panel-loaded">Nội dung đã phục hồi</div>,
          };
        }, 0);

        function ParentWithState() {
          const [count, setCount] = useState(0);
          return (
            <div>
              <button
                type="button"
                data-testid="parent-inc-btn"
                onClick={() => setCount((c) => c + 1)}
              >
                Đếm: {count}
              </button>
              <ChunkErrorBoundary>
                <Suspense fallback={<div role="status" aria-live="polite">Đang tải...</div>}>
                  <LazyPanel />
                </Suspense>
              </ChunkErrorBoundary>
            </div>
          );
        }

        render(<ParentWithState />);

        const incBtn = screen.getByTestId('parent-inc-btn');
        fireEvent.click(incBtn);
        fireEvent.click(incBtn);
        fireEvent.click(incBtn);
        expect(incBtn.textContent).toBe('Đếm: 3');

        const alertBox = await screen.findByRole('alert');
        expect(alertBox.getAttribute('aria-live')).toBe('assertive');
        const retryBtn = within(alertBox).getByRole('button', { name: 'Thử tải lại' });
        expect(retryBtn.className).toContain('min-h-[44px]');

        fireEvent.click(retryBtn);

        expect(await screen.findByTestId('lazy-panel-loaded')).toBeTruthy();
        expect(attempts).toBe(2);
        expect(reloadSpy).not.toHaveBeenCalled();
        expect(screen.getByTestId('parent-inc-btn').textContent).toBe('Đếm: 3');
      } finally {
        Object.defineProperty(window, 'location', {
          configurable: true,
          value: originalLocation,
        });
        errorSpy.mockRestore();
      }
    });

    it('guards vite:preloadError when offline (navigator.onLine === false) and reloads at most once online', async () => {
      const rootDiv = document.createElement('div');
      rootDiv.id = 'root';
      document.body.appendChild(rootDiv);

      const originalLocation = window.location;
      const originalOnLineDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine');
      const reloadSpy = vi.fn();
      let onlineFlag = false;

      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...originalLocation, reload: reloadSpy },
      });
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        get: () => onlineFlag,
      });

      vi.resetModules();
      vi.doMock('../src/App', () => ({
        App: () => <div data-testid="mock-root-app" />,
      }));
      vi.doMock('react-dom/client', () => ({
        createRoot: () => ({ render: vi.fn() }),
      }));

      try {
        await import('../src/main');
        window.sessionStorage.clear();

        const offlineEvent = new Event('vite:preloadError', { cancelable: true });
        window.dispatchEvent(offlineEvent);
        expect(offlineEvent.defaultPrevented).toBe(false);
        expect(reloadSpy).not.toHaveBeenCalled();

        onlineFlag = true;
        const firstOnlineEvent = new Event('vite:preloadError', { cancelable: true });
        window.dispatchEvent(firstOnlineEvent);
        expect(firstOnlineEvent.defaultPrevented).toBe(true);
        expect(reloadSpy).toHaveBeenCalledTimes(1);

        const secondOnlineEvent = new Event('vite:preloadError', { cancelable: true });
        window.dispatchEvent(secondOnlineEvent);
        expect(secondOnlineEvent.defaultPrevented).toBe(false);
        expect(reloadSpy).toHaveBeenCalledTimes(1);
      } finally {
        vi.doUnmock('../src/App');
        vi.doUnmock('react-dom/client');
        vi.resetModules();
        rootDiv.remove();
        Object.defineProperty(window, 'location', {
          configurable: true,
          value: originalLocation,
        });
        if (originalOnLineDesc) {
          Object.defineProperty(Navigator.prototype, 'onLine', originalOnLineDesc);
        } else {
          delete (navigator as { onLine?: boolean }).onLine;
        }
      }
    });
  });

  // -------------------------------------------------------------------------
  // 2. Corrupt JSON & QuotaExceededError / SecurityError localStorage resilience
  // -------------------------------------------------------------------------
  describe('2. Corrupt JSON, QuotaExceededError & SecurityError localStorage resilience', () => {
    it('falls back gracefully on corrupt JSON and storage exceptions across all 5 storage modules', () => {
      const profile = createSyntheticProfile();

      // Corrupt JSON payloads
      window.localStorage.setItem('vanmenh.profiles.v1', '{broken-json');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'unknown-theme');
      window.localStorage.setItem(READING_PREFS_STORAGE_KEY, '{broken-json');
      window.localStorage.setItem(WORKSPACE_PREFS_STORAGE_KEY, '{broken-json');
      window.localStorage.setItem(SACRED_AUDIO_PREFS_KEY, '{broken-json');

      expect(loadSavedProfiles()).toEqual([]);
      expect(readStoredTheme('/')).toBe('son-mai');
      expect(hasStoredThemePreference()).toBe(false);
      expect(readStoredReadingPrefs()).toEqual(DEFAULT_READING_PREFS);
      expect(readStoredWorkspacePrefs()).toEqual(DEFAULT_WORKSPACE_PREFS);
      expect(readStoredSacredAudioPrefs()).toEqual(DEFAULT_SACRED_AUDIO_PREFS);

      // SecurityError on getItem + QuotaExceededError on setItem
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('Blocked by private mode', 'SecurityError');
      });
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      });

      expect(() => loadSavedProfiles()).not.toThrow();
      expect(loadSavedProfiles()).toEqual([]);
      expect(() => saveProfileToStorage(profile)).not.toThrow();
      expect(() => deleteProfileFromStorage(profile.id)).not.toThrow();

      expect(readStoredTheme('/')).toBe('son-mai');
      expect(hasStoredThemePreference()).toBe(false);
      expect(() => applySacredThemeToDocument('hoang-giay', true)).not.toThrow();
      expect(document.documentElement.dataset.theme).toBe('hoang-giay');

      expect(readStoredReadingPrefs()).toEqual(DEFAULT_READING_PREFS);
      expect(() =>
        applyReadingPrefsToDocument({ ...DEFAULT_READING_PREFS, size: 'lg' }, true),
      ).not.toThrow();
      expect(document.documentElement.dataset.readingSize).toBe('lg');

      expect(readStoredWorkspacePrefs()).toEqual(DEFAULT_WORKSPACE_PREFS);
      expect(() =>
        applyWorkspacePrefsToDocument({ ...DEFAULT_WORKSPACE_PREFS, chartDensity: 'spacious' }, true),
      ).not.toThrow();
      expect(document.documentElement.dataset.chartDensity).toBe('spacious');

      expect(readStoredSacredAudioPrefs()).toEqual(DEFAULT_SACRED_AUDIO_PREFS);
      expect(() => writeStoredSacredAudioPrefs(DEFAULT_SACRED_AUDIO_PREFS)).not.toThrow();

      expect(getItemSpy).toHaveBeenCalled();
      expect(setItemSpy).toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // 3. 12-palace grid (PalaceEditorialSheet / PalaceCell) ARIA + roving tabIndex
  // -------------------------------------------------------------------------
  describe('3. 12-palace grid ARIA labels, roving tabIndex & keyboard navigation', () => {
    it('exposes descriptive aria-label, roving tabIndex (1 zero, 11 -1), and Arrow/Home/End navigation on .laso-palace[role="button"]', () => {
      stubMatchMedia({ isDesktop: true });
      const bundle = createMockBundle('saigon-1968');
      const palaceScores = createSyntheticPalaceScores();

      const { container } = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceEditorialSheet
              profileName="Minh An"
              gender="male"
              sheet={bundle.activeSheet}
              temporal={bundle.temporal}
              readingDocument={bundle.readingDocument}
              palaceScores={palaceScores}
              studioMode={true}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      const cells = Array.from(
        container.querySelectorAll<HTMLElement>('.laso-palace[role="button"]'),
      );
      expect(cells).toHaveLength(12);

      // Strictly 1 roving tabStop (0) and 11 (-1)
      expect(cells.filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(1);
      expect(cells.filter((el) => el.getAttribute('tabindex') === '-1')).toHaveLength(11);

      // Every palace cell has descriptive aria-label including palace, stem/branch, stars, classical 2-axis assessment (zero /100)
      for (const cell of cells) {
        const label = cell.getAttribute('aria-label') ?? '';
        expect(label).toMatch(/^Cung\s+/);
        expect(label).toMatch(/Bậc\s+.+\s+·\s+Nội lực\s+.+\s+·\s+Áp lực\s+.+/);
        expect(label).not.toMatch(/\/100/);
      }
      const menhLabel = cells.find((c) => c.classList.contains('menh-palace'))?.getAttribute('aria-label') ?? '';
      expect(menhLabel).toContain('Cung Mệnh');
      expect(menhLabel).toContain('Chính tinh: Tử Vi');

      const vcdCell = cells.find((c) => (c.getAttribute('aria-label') ?? '').includes('Vô Chính Diệu'));
      expect(vcdCell).toBeDefined();

      // Focus active tabIndex=0 cell and navigate with ArrowRight -> ArrowLeft -> End -> Home
      const initialTabStop = cells.find((el) => el.getAttribute('tabindex') === '0')!;
      const initialIndex = cells.indexOf(initialTabStop);
      initialTabStop.focus();
      expect(document.activeElement).toBe(initialTabStop);

      fireEvent.keyDown(initialTabStop, { key: 'ArrowRight' });
      const nextIndex = (initialIndex + 1) % cells.length;
      expect(document.activeElement).toBe(cells[nextIndex]);
      expect(cells[nextIndex]!.getAttribute('tabindex')).toBe('0');
      expect(cells.filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(1);

      fireEvent.keyDown(cells[nextIndex]!, { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(cells[initialIndex]);
      expect(cells[initialIndex]!.getAttribute('tabindex')).toBe('0');

      fireEvent.keyDown(cells[initialIndex]!, { key: 'End' });
      expect(document.activeElement).toBe(cells[11]);
      expect(cells[11]!.getAttribute('tabindex')).toBe('0');

      fireEvent.keyDown(cells[11]!, { key: 'Home' });
      expect(document.activeElement).toBe(cells[0]);
      expect(cells[0]!.getAttribute('tabindex')).toBe('0');

      fireEvent.keyDown(cells[0]!, { key: 'Enter' });
      expect(cells[0]!.getAttribute('aria-pressed')).toBe('true');

      // Theme subscription updates sightline opacity without MutationObserver
      act(() => {
        applySacredThemeToDocument('son-mai', false);
      });
      const sightlines = screen.getByTestId('laso-sightlines');
      expect(sightlines.getAttribute('data-sightline-theme')).toBe('son-mai');
      expect(sightlines.getAttribute('data-sightline-opacity')).toBe('0.58');
    });
  });

  // -------------------------------------------------------------------------
  // 4. StudioShell & EastLandingShell landmarks, skip links & mobile roving nav
  // -------------------------------------------------------------------------
  describe('4. StudioShell & EastLandingShell landmarks, skip links & mobile roving nav', () => {
    it('renders skip-to-content before header, top-level footer outside main, and roving mobile nav', () => {
      stubMatchMedia({ isDesktop: false });
      const profile = createSyntheticProfile();
      const onSelectMobileTab = vi.fn();

      const { container, rerender } = render(
        <StudioShell
          theme="son-mai"
          activeView="la-so"
          mobileActiveTab="luan-giai"
          profile={profile}
          hasCast={true}
          savedProfiles={[profile]}
          onToggleTheme={vi.fn()}
          onNavigateHome={vi.fn()}
          onSelectView={vi.fn()}
          onSelectMobileTab={onSelectMobileTab}
          onNewProfile={vi.fn()}
          onOpenSavedModal={vi.fn()}
          onLoadSavedProfile={vi.fn()}
        >
          <div data-testid="studio-inner-content">Nội dung Studio</div>
        </StudioShell>,
      );

      const skipLink = container.querySelector<HTMLAnchorElement>('a[href="#top"]');
      const header = container.querySelector('header');
      const main = container.querySelector('main#top');
      const footer = container.querySelector('footer');
      expect(skipLink?.textContent?.trim()).toBe('Bỏ qua tới nội dung chính');
      expect(header).not.toBeNull();
      expect(main).not.toBeNull();
      expect(footer).not.toBeNull();
      expect(
        Boolean(skipLink!.compareDocumentPosition(header!) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBe(true);
      expect(main!.querySelector('footer')).toBeNull();

      const mobileNavLandmark = screen.getByRole('navigation', {
        name: 'Điều hướng Studio di động',
      });
      const tablist = within(mobileNavLandmark).getByTestId('studio-mobile-nav');
      expect(tablist.getAttribute('role')).toBe('tablist');

      const mobileTabs = within(tablist).getAllByRole('tab');
      expect(mobileTabs).toHaveLength(4);
      expect(mobileTabs.map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);

      mobileTabs[0]!.focus();
      fireEvent.keyDown(mobileTabs[0]!, { key: 'ArrowRight' });
      expect(onSelectMobileTab).toHaveBeenCalledWith('la-so');
      expect(document.activeElement).toBe(mobileTabs[1]);

      rerender(
        <StudioShell
          theme="son-mai"
          activeView="la-so"
          mobileActiveTab="la-so"
          profile={profile}
          hasCast={true}
          savedProfiles={[profile]}
          onToggleTheme={vi.fn()}
          onNavigateHome={vi.fn()}
          onSelectView={vi.fn()}
          onSelectMobileTab={onSelectMobileTab}
          onNewProfile={vi.fn()}
          onOpenSavedModal={vi.fn()}
          onLoadSavedProfile={vi.fn()}
        >
          <div data-testid="studio-inner-content">Nội dung Studio</div>
        </StudioShell>,
      );
      expect(mobileTabs[1]!.getAttribute('tabindex')).toBe('0');

      fireEvent.keyDown(mobileTabs[1]!, { key: 'ArrowLeft' });
      expect(onSelectMobileTab).toHaveBeenCalledWith('luan-giai');
    });

    it('renders skip-to-content before header and #top main target in EastLandingShell', () => {
      stubMatchMedia({ isDesktop: true });
      const profile = createSyntheticProfile();

      const { container } = render(
        <EastLandingShell
          isAgentsRoute={false}
          theme="son-mai"
          audioPlaying={false}
          audioUserElement={null}
          readingPrefs={DEFAULT_READING_PREFS}
          savedProfilesCount={1}
          hasCast={false}
          hasRealBirthDate={true}
          bundle={null}
          profile={profile}
          isLunarDivergentVnCn={false}
          onChangeReadingPrefs={vi.fn()}
          onToggleTheme={vi.fn()}
          onToggleAudio={vi.fn()}
          onNavigateHome={vi.fn()}
          onOpenWest={vi.fn()}
          onOpenAgents={vi.fn()}
          onOpenStudio={vi.fn()}
          onOpenSavedProfiles={vi.fn()}
          onOpenHopBan={vi.fn()}
          onOpenMethodology={vi.fn()}
          onOpenGieoQue={vi.fn()}
          onUpdateProfile={vi.fn()}
          onSelectPreset={vi.fn()}
          onResetBlank={vi.fn()}
          onProceedStep2={vi.fn()}
          onSkipToStep3={vi.fn()}
        />,
      );

      const skipLink = container.querySelector<HTMLAnchorElement>('a[href="#top"]');
      const header = container.querySelector('header');
      const main = container.querySelector('main#top');
      expect(skipLink?.textContent?.trim()).toBe('Bỏ qua tới nội dung chính');
      expect(header).not.toBeNull();
      expect(main).not.toBeNull();
      expect(
        Boolean(skipLink!.compareDocumentPosition(header!) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // 5. Heading order across DualLayerPalaceSheet, MethodologyPage, AppErrorBoundary
  // -------------------------------------------------------------------------
  describe('5. Heading hierarchy without h2 -> h4 skips', () => {
    it('maintains sequential heading levels in DualLayerPalaceSheet plain and scholarly layers', () => {
      stubMatchMedia({ isDesktop: true });
      const bundle = createMockBundle('saigon-1968');
      const scores = createSyntheticPalaceScores();
      const menhBranch = bundle.activeSheet.menhBranch;
      const menhPalace = bundle.activeSheet.palacesByBranch[menhBranch]!;
      const menhScore = scores.find((s) => s.branchIndex === menhBranch) ?? null;
      const menhReading = bundle.readingDocument?.palaceDetailsByBranch?.[menhBranch] ?? null;

      render(
        <DualLayerPalaceSheet
          palace={menhPalace}
          sheet={bundle.activeSheet}
          palaceScore={menhScore}
          palaceReading={menhReading}
          provenanceChips={bundle.allProvenanceChips}
          onClose={vi.fn()}
        />,
      );

      const assertNoHeadingSkips = (rootEl: HTMLElement) => {
        const headings = Array.from(rootEl.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        expect(headings.length).toBeGreaterThan(0);
        let prevLevel = Number(headings[0]!.tagName.slice(1));
        expect(prevLevel).toBe(2);
        for (let i = 1; i < headings.length; i += 1) {
          const level = Number(headings[i]!.tagName.slice(1));
          expect(level).toBeLessThanOrEqual(prevLevel + 1);
          prevLevel = level;
        }
      };

      const dialog = screen.getByTestId('palace-dual-sheet');
      assertNoHeadingSkips(dialog);

      fireEvent.click(screen.getByTestId('palace-scholarly-toggle'));
      expect(screen.getByTestId('palace-scholarly-layer')).toBeTruthy();
      assertNoHeadingSkips(dialog);
    });

    it('exposes #methodology-benchmark-heading in MethodologyPage and <h1> in AppErrorBoundary', () => {
      const { container } = render(<MethodologyPage />);
      const benchmarkHeading = container.querySelector('#methodology-benchmark-heading');
      expect(benchmarkHeading).not.toBeNull();
      expect(benchmarkHeading!.tagName).toBe('H3');

      const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      let prev = 1;
      for (const h of headings) {
        const level = Number(h.tagName.slice(1));
        expect(level).toBeLessThanOrEqual(prev + 1);
        prev = level;
      }

      const errView = render(
        <AppErrorBoundary initialError={new Error('Synthetic failure')}>
          <div>Child</div>
        </AppErrorBoundary>,
      );
      const alert = errView.getByRole('alert');
      const h1 = alert.querySelector('h1');
      expect(h1).not.toBeNull();
      expect(h1!.textContent).toContain('Không thể hiển thị lá số');
    });
  });

  // -------------------------------------------------------------------------
  // 6. prefers-reduced-motion: reduce scrolling
  // -------------------------------------------------------------------------
  describe('6. prefers-reduced-motion scrolling behavior', () => {
    it('uses behavior: "auto" when prefers-reduced-motion matches and "smooth" otherwise', () => {
      const scrollToSpy = vi.fn();
      const scrollIntoViewSpy = vi.fn();
      const elemScrollToSpy = vi.fn();
      const mockEl = {
        scrollIntoView: scrollIntoViewSpy,
        scrollTo: elemScrollToSpy,
      } as unknown as Element;

      stubMatchMedia({ reducedMotion: true });
      expect(prefersReducedMotion()).toBe(true);
      expect(getPreferredScrollBehavior()).toBe('auto');
      scrollWithReducedMotion({ scrollTo: scrollToSpy } as unknown as Window, { top: 120 });
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 120, left: 0, behavior: 'auto' });
      scrollWithReducedMotion(mockEl, { block: 'start' });
      expect(scrollIntoViewSpy).toHaveBeenCalledWith({
        block: 'start',
        inline: undefined,
        behavior: 'auto',
      });
      expect(elemScrollToSpy).not.toHaveBeenCalled();

      stubMatchMedia({ reducedMotion: false });
      expect(prefersReducedMotion()).toBe(false);
      expect(getPreferredScrollBehavior()).toBe('smooth');
      scrollWithReducedMotion({ scrollTo: scrollToSpy } as unknown as Window, { top: 0 });
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });
      scrollWithReducedMotion(mockEl, { block: 'center' });
      expect(scrollIntoViewSpy).toHaveBeenCalledWith({
        block: 'center',
        inline: undefined,
        behavior: 'smooth',
      });
      expect(elemScrollToSpy).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // 7. Programmatic WCAG 2.1 AA contrast + zero MutationObserver source audit
  // -------------------------------------------------------------------------
  describe('7. Programmatic WCAG 2.1 AA contrast & zero MutationObserver source audit', () => {
    it('satisfies WCAG 2.1 AA contrast ratios on both hoang-giay and son-mai and preserves focus rules', () => {
      const appCss = fs.readFileSync(path.join(SRC_ROOT, 'styles/app.css'), 'utf8').replace(/\r\n/g, '\n');

      const hoangGiay = extractCssThemeTokens(
        appCss,
        '[data-theme="hoang-giay"],\n[data-scroll-theme="hoang-giay"]',
      );
      const sonMai = extractCssThemeTokens(
        appCss,
        ':root[data-theme="son-mai"],\n[data-theme="son-mai"],\n[data-scroll-theme="son-mai"]',
      );

      for (const [themeName, tokens] of [
        ['hoang-giay', hoangGiay],
        ['son-mai', sonMai],
      ] as const) {
        const bgCanvas = tokens['--bg-canvas']!;
        const bgSurface = tokens['--bg-surface']!;
        expect(bgCanvas).toMatch(/^#[0-9A-F]{6}$/i);
        expect(bgSurface).toMatch(/^#[0-9A-F]{6}$/i);

        for (const fgToken of [
          '--ink-deep',
          '--ink-secondary',
          '--ink-muted',
          '--vermilion-ink',
          '--astral-gold-ink',
          '--jade-ink',
        ] as const) {
          const fgHex = tokens[fgToken]!;
          expect(fgHex, `${themeName} ${fgToken}`).toMatch(/^#[0-9A-F]{6}$/i);
          expect(
            contrastRatio(fgHex, bgCanvas),
            `${themeName} ${fgToken} on --bg-canvas`,
          ).toBeGreaterThanOrEqual(4.5);
          expect(
            contrastRatio(fgHex, bgSurface),
            `${themeName} ${fgToken} on --bg-surface`,
          ).toBeGreaterThanOrEqual(4.5);
        }

        const focusRingHex = tokens['--focus-ring-ink']!;
        expect(
          contrastRatio(focusRingHex, bgCanvas),
          `${themeName} --focus-ring-ink on --bg-canvas`,
        ).toBeGreaterThanOrEqual(3.0);
        expect(
          contrastRatio(focusRingHex, bgSurface),
          `${themeName} --focus-ring-ink on --bg-surface`,
        ).toBeGreaterThanOrEqual(3.0);

        const ctaText = tokens['--vermilion-cta-text']!;
        const ctaBg = tokens['--vermilion-anchor']!;
        expect(
          contrastRatio(ctaText, ctaBg),
          `${themeName} CTA contrast`,
        ).toBeGreaterThanOrEqual(4.5);
      }

      expect(appCss).toContain('.laso-palace:focus-visible');
      expect(appCss).toContain('@media (forced-colors: active)');

      for (const relPath of [
        'components/PalaceEditorialSheet.tsx',
        'components/palace-editorial/PalaceSightlineOverlay.tsx',
        'components/FeedbackWidget.tsx',
      ]) {
        const src = fs.readFileSync(path.join(SRC_ROOT, relPath), 'utf8');
        expect(src, `${relPath} must not use MutationObserver`).not.toMatch(/MutationObserver/);
      }
    });
  });

  // -------------------------------------------------------------------------
  // 8. Manifest, Canonical, Progressbar, Accordion, Roving Tabs & Tabpanels
  // -------------------------------------------------------------------------
  describe('8. Manifest, canonical, progressbar, aria-expanded, and roving tabpanels', () => {
    it('verifies manifest.webmanifest theme/background colors and index.html canonical link', () => {
      const manifestRaw = fs.readFileSync(
        path.join(WEB_ROOT, 'public/manifest.webmanifest'),
        'utf8',
      );
      const manifest = JSON.parse(manifestRaw) as {
        theme_color?: string;
        background_color?: string;
      };
      expect(manifest.theme_color).toBe('#120E0B');
      expect(manifest.background_color).toBe('#120E0B');

      const indexHtml = fs.readFileSync(path.join(WEB_ROOT, 'index.html'), 'utf8');
      expect(indexHtml).toMatch(
        /<link\s+rel=["']canonical["']\s+href=["']https:\/\/vanmenh-tuvi\.vercel\.app\/["']\s*\/?>/,
      );
    });

    it('renders <h1>, accessible .vm-score-track progressbars, and keyboard SVG wave in ExpertOverviewTab', () => {
      const bundle = createMockBundle('saigon-1968');
      const report = createSyntheticExpertReport();

      const { container } = render(
        <ExpertOverviewTab
          bundle={bundle}
          report={report}
          readingMode="expert"
          onInspectPalace={vi.fn()}
          onGoToHandbook={vi.fn()}
          onGoToQa={vi.fn()}
          onGoToRectification={vi.fn()}
        />,
      );

      expect(container.querySelector('h1')).not.toBeNull();
      const tracks = Array.from(container.querySelectorAll('.vm-score-track'));
      expect(tracks.length).toBeGreaterThan(0);
      for (const track of tracks) {
        expect(track.getAttribute('role')).toBe('progressbar');
        expect(Number(track.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
        expect(track.getAttribute('aria-valuemin')).toBe('0');
        expect(track.getAttribute('aria-valuemax')).toBe('100');
      }

      const waveGroup = container.querySelector('svg[role="group"]');
      expect(waveGroup).not.toBeNull();
      const waveDots = Array.from(waveGroup!.querySelectorAll<SVGGElement>('[role="button"]'));
      expect(waveDots).toHaveLength(12);
      expect(waveDots.filter((d) => d.getAttribute('tabindex') === '0')).toHaveLength(1);
    });

    it('tracks aria-expanded on MobilePalaceDeck progressive disclosure button', () => {
      const bundle = createMockBundle('saigon-1968');
      render(
        <MobilePalaceDeck
          sheet={bundle.activeSheet}
          selectedBranch={bundle.activeSheet.menhBranch}
          onSelectBranch={vi.fn()}
        />,
      );

      const toggleBtn = screen.getByRole('button', { name: /Xem thêm \d+ cung còn lại/i });
      expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
      fireEvent.click(toggleBtn);
      expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    });

    it('wires roving tabIndex and aria-controls/tabpanel across HanVietGlossaryDrawer, AgentsGuidePage & ExtendedToolsTab', async () => {
      stubMatchMedia({ isDesktop: true });
      const bundle = createMockBundle('saigon-1968');
      const profile = createSyntheticProfile();

      // 1. HanVietGlossaryDrawer
      const glossary = render(
        <HanVietGlossaryDrawer open={true} onOpenChange={vi.fn()} bundle={bundle} />,
      );
      const glossaryDialog = await screen.findByRole('dialog');
      const glossaryTablist = within(glossaryDialog).getByRole('tablist', {
        name: 'Lọc theo nhóm thuật ngữ',
      });
      const glossaryTabs = within(glossaryTablist).getAllByRole('tab');
      expect(glossaryTabs.filter((t) => t.getAttribute('tabindex') === '0')).toHaveLength(1);
      expect(glossaryTabs[0]!.getAttribute('aria-controls')).toBe('glossary-results-panel');

      glossaryTabs[0]!.focus();
      fireEvent.keyDown(glossaryTabs[0]!, { key: 'ArrowRight' });
      expect(glossaryTabs[1]!.getAttribute('aria-selected')).toBe('true');
      const glossaryPanel = within(glossaryDialog).getByRole('tabpanel');
      expect(glossaryPanel.id).toBe('glossary-results-panel');
      expect(glossaryPanel.getAttribute('aria-labelledby')).toBe(glossaryTabs[1]!.id);
      glossary.unmount();

      // 2. AgentsGuidePage (Remote + Local MCP tablists)
      const agents = render(<AgentsGuidePage onBack={vi.fn()} />);
      const remoteTablist = screen.getByRole('tablist', {
        name: 'Cấu hình Remote MCP theo ứng dụng',
      });
      const remoteTabs = within(remoteTablist).getAllByRole('tab');
      expect(remoteTabs.filter((t) => t.getAttribute('tabindex') === '0')).toHaveLength(1);
      remoteTabs[0]!.focus();
      fireEvent.keyDown(remoteTabs[0]!, { key: 'ArrowRight' });
      expect(remoteTabs[1]!.getAttribute('aria-selected')).toBe('true');
      const remotePanel = document.getElementById('remote-mcp-panel');
      expect(remotePanel?.getAttribute('role')).toBe('tabpanel');
      expect(remotePanel?.getAttribute('aria-labelledby')).toBe(remoteTabs[1]!.id);

      const localTablist = screen.getByRole('tablist', {
        name: 'Chọn ứng dụng AI Agent cục bộ',
      });
      const localTabs = within(localTablist).getAllByRole('tab');
      expect(localTabs.filter((t) => t.getAttribute('tabindex') === '0')).toHaveLength(1);
      localTabs[0]!.focus();
      fireEvent.keyDown(localTabs[0]!, { key: 'ArrowRight' });
      expect(localTabs[1]!.getAttribute('aria-selected')).toBe('true');
      const localPanel = document.getElementById('local-mcp-panel');
      expect(localPanel?.getAttribute('role')).toBe('tabpanel');
      expect(localPanel?.getAttribute('aria-labelledby')).toBe(localTabs[1]!.id);
      agents.unmount();

      // 3. ExtendedToolsTab
      render(
        <ExtendedToolsTab
          initialSubTab="hop-ban"
          profile={profile}
          bundle={bundle}
          rectification={null}
          rectError={null}
          userAge={32}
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

      const extTablist = screen.getByRole('tablist', { name: 'Công cụ chuyên sâu và tiện ích' });
      const extTabs = within(extTablist).getAllByRole('tab');
      expect(extTabs.filter((t) => t.getAttribute('tabindex') === '0')).toHaveLength(1);
      const activeExtTab = extTabs.find((t) => t.getAttribute('aria-selected') === 'true')!;
      const extPanel = screen.getByRole('tabpanel');
      expect(extPanel.id).toBe(activeExtTab.getAttribute('aria-controls'));
      expect(extPanel.getAttribute('aria-labelledby')).toBe(activeExtTab.id);

      const activeIdx = extTabs.indexOf(activeExtTab);
      activeExtTab.focus();
      fireEvent.keyDown(activeExtTab, { key: 'ArrowRight' });
      const nextExtTab = extTabs[(activeIdx + 1) % extTabs.length]!;
      await waitFor(() => {
        expect(nextExtTab.getAttribute('aria-selected')).toBe('true');
      });
      expect(screen.getByRole('tabpanel').id).toBe(nextExtTab.getAttribute('aria-controls'));
    });
  });
});
