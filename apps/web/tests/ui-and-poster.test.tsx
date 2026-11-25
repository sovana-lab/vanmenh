import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ExecutiveSummaryCard } from '../src/components/ExecutiveSummaryCard';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { MonthlyTransitTimeline } from '../src/components/MonthlyTransitTimeline';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { buildPosterSvgMarkup } from '../src/components/RetinaPosterModal';
import { ScholarlyXRayDrawer } from '../src/components/ScholarlyXRayDrawer';
import { SelectedPalaceDrawer } from '../src/components/SelectedPalaceDrawer';
import { Step3Synthesis } from '../src/components/Step3Synthesis';
import { TopographicTimeRing } from '../src/components/TopographicTimeRing';
import {
  buildRectificationViewModel,
  computeFullWebBundle,
  ensureSovanaBrowserData,
  initWebRectificationState,
  preloadRectificationBank,
  preloadVanmenhKb,
} from '../src/lib/engineBridge';
import { DEMO_PRESETS, parseProfileFromUrl, serializeProfileToUrl } from '../src/lib/urlState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mountedRoot: Root | null = null;
let mountedContainer: HTMLDivElement | null = null;

function mountWithLazyMotion(
  ui: React.ReactElement,
  reducedMotion: 'user' | 'always' = 'user',
): HTMLDivElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  mountedContainer = container;
  mountedRoot = createRoot(container);
  act(() => {
    mountedRoot!.render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion={reducedMotion}>{ui}</MotionConfig>
      </LazyMotion>,
    );
  });
  return container;
}

afterEach(() => {
  if (mountedRoot) {
    act(() => {
      mountedRoot!.unmount();
    });
    mountedRoot = null;
  }
  if (mountedContainer) {
    mountedContainer.remove();
    mountedContainer = null;
  }
});

describe('UI Choreography, #hash Privacy URLs, Dual-Layout Poster Export & Scholarly Drawer', () => {
  beforeAll(async () => {
    await ensureSovanaBrowserData();
    await Promise.all([preloadVanmenhKb(), preloadRectificationBank()]);
  });

  it('serializes profiles to #hash fragments, supports maskName=true privacy mode, and round-trips both #hash and legacy ?query', () => {
    const profile = DEMO_PRESETS[2]!.profile;

    const unmaskedUrl = serializeProfileToUrl(profile, 3);
    expect(unmaskedUrl).toContain('#');
    expect(unmaskedUrl).not.toContain('?name=');
    expect(unmaskedUrl).not.toContain('mask=1');

    const unmaskedHash = new URL(unmaskedUrl).hash;
    const parsedUnmasked = parseProfileFromUrl(unmaskedHash);
    expect(parsedUnmasked).not.toBeNull();
    expect(parsedUnmasked!.step).toBe(3);
    expect(parsedUnmasked!.profile.fullName).toBe(profile.fullName);
    expect(parsedUnmasked!.profile.birthLocation).toBe(profile.birthLocation);

    const maskedUrl = serializeProfileToUrl(profile, 2, { maskName: true });
    expect(maskedUrl).toContain('#');
    expect(maskedUrl).toContain('mask=1');
    expect(maskedUrl).not.toContain(encodeURIComponent(profile.fullName));

    const parsedMasked = parseProfileFromUrl(maskedUrl);
    expect(parsedMasked).not.toBeNull();
    expect(parsedMasked!.step).toBe(2);
    expect(parsedMasked!.profile.fullName).toBe('Ẩn danh');

    const legacyQuery =
      '?name=H%E1%BB%93+S%C6%A1+C%C5%A9&y=1988&m=11&d=22&h=8&min=15&loc=H%C3%A0+N%E1%BB%99i&step=3';
    const parsedLegacy = parseProfileFromUrl(legacyQuery);
    expect(parsedLegacy).not.toBeNull();
    expect(parsedLegacy!.step).toBe(3);
    expect(parsedLegacy!.profile.fullName).toBe('Hồ Sơ Cũ');
    expect(parsedLegacy!.profile.year).toBe(1988);
  });

  it('renders both Traditional 12-Palace and Topographic poster SVGs with embedded @font-face CSS and optional identity masking', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = computeFullWebBundle(profile, null, null);

    const svgNoFont = buildPosterSvgMarkup(profile, bundle);
    expect(svgNoFont).toContain('<defs>');
    expect(svgNoFont).not.toContain('<style>');
    expect(svgNoFont).toContain('LÁ SỐ TỬ VI THẬP NHỊ CUNG');

    const fakeFontCss =
      "@font-face { font-family: 'Be Vietnam Pro'; src: url(data:font/woff2;base64,AAAA) format('woff2'); }";
    const svgWithFont = buildPosterSvgMarkup(profile, bundle, fakeFontCss, {
      layout: 'traditional',
      maskIdentity: false,
    });
    expect(svgWithFont).toMatch(/<defs>[\s\S]*<style>@font-face[\s\S]*<\/style>[\s\S]*<\/defs>/);
    expect(svgWithFont).toContain('VẬN MỆNH — ĐƯỜNG VÂN THỜI GIAN &amp; TỌA ĐỘ · LỊCH PHÁP THIÊN VĂN DE440s');
    expect(svgWithFont).toContain(profile.fullName);

    const maskedTopographic = buildPosterSvgMarkup(profile, bundle, fakeFontCss, {
      layout: 'topographic',
      maskIdentity: true,
    });
    expect(maskedTopographic).toContain('BẢN ĐỒ ĐỊA HÌNH THỜI GIAN &amp; TỨ TRỤ');
    expect(maskedTopographic).toContain('Hồ Sơ Ẩn Danh');
    expect(maskedTopographic).toContain('Đã ẩn theo chế độ riêng tư');
    expect(maskedTopographic).not.toContain(profile.fullName);
  });

  it('renders ExecutiveSummaryCard & 12-month MonthlyTransitTimeline with interactive month switching', async () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = computeFullWebBundle(profile, null, null);

    const execHtml = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <ExecutiveSummaryCard profile={profile} bundle={bundle} />
      </LazyMotion>,
    );
    expect(execHtml).toContain('BẢN ĐÚC KẾT ĐỜI THƯỜNG · ĐỌC TRONG 60 GIÂY');
    expect(execHtml).toContain(profile.fullName);
    expect(execHtml).toContain('Cốt cách Mệnh / Thân');
    expect(execHtml).toContain('Sự nghiệp &amp; Tài chính');
    expect(execHtml).toContain('Gia đạo &amp; Sức khỏe');

    const onSelectBranch = vi.fn();
    const timelineDom = mountWithLazyMotion(
      <MonthlyTransitTimeline sheet={bundle.activeSheet} onSelectBranch={onSelectBranch} />,
    );

    const monthTabs = timelineDom.querySelectorAll('[role="tab"]');
    expect(monthTabs).toHaveLength(12);
    expect(timelineDom.textContent).toContain('Tháng 1');
    expect(timelineDom.textContent).toContain('Tháng 12');

    const month7Tab = Array.from(monthTabs).find((t) => t.textContent?.includes('Tháng 7')) as HTMLButtonElement;
    expect(month7Tab).toBeDefined();
    act(() => {
      month7Tab.click();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 260));
    });
    expect(month7Tab.getAttribute('aria-selected')).toBe('true');
    expect(timelineDom.textContent).toContain('Gợi ý nhịp hành động Tháng 7');

    const jumpBtn = Array.from(timelineDom.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Soi cung'),
    ) as HTMLButtonElement;
    expect(jumpBtn).toBeDefined();
    act(() => {
      jumpBtn.click();
    });
    expect(onSelectBranch).toHaveBeenCalledTimes(1);
  });

  it('renders SelectedPalaceDrawer with Vô Chính Diệu borrowed opposite-palace major stars and MobilePalaceDeck prev/next controls', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = computeFullWebBundle(profile, null, null);
    const vcdPalace = bundle.activeSheet.palacesByBranch.find(
      (p) => p.voChinhDieu && p.borrowedMajorStars.length > 0,
    );
    expect(vcdPalace).toBeDefined();

    const drawerDom = mountWithLazyMotion(
      <SelectedPalaceDrawer
        palace={vcdPalace!}
        sheet={bundle.activeSheet}
        provenanceChips={bundle.allProvenanceChips}
        showScholarlyXRay={false}
        onSelectBranch={() => {}}
        onClose={() => {}}
      />,
    );
    expect(drawerDom.textContent).toContain('Vô Chính Diệu — Mượn Chính tinh đối cung');
    expect(drawerDom.textContent).toContain(vcdPalace!.borrowedMajorStars[0]!.name);

    const onDeckSelect = vi.fn();
    const onOpenDrawer = vi.fn();
    const deckDom = mountWithLazyMotion(
      <MobilePalaceDeck
        sheet={bundle.activeSheet}
        selectedBranch={2}
        onSelectBranch={onDeckSelect}
        onOpenDrawer={onOpenDrawer}
      />,
    );

    const prevBtn = deckDom.querySelector('button[aria-label="Cung trước"]') as HTMLButtonElement;
    const nextBtn = deckDom.querySelector('button[aria-label="Cung tiếp"]') as HTMLButtonElement;
    expect(prevBtn).not.toBeNull();
    expect(nextBtn).not.toBeNull();

    act(() => {
      prevBtn.click();
    });
    expect(onDeckSelect).toHaveBeenCalledWith(1);
    expect(onOpenDrawer).not.toHaveBeenCalled();

    act(() => {
      nextBtn.click();
    });
    expect(onDeckSelect).toHaveBeenCalledWith(3);
    expect(onOpenDrawer).not.toHaveBeenCalled();

    const activePalaceName = bundle.activeSheet.palacesByBranch[2]!.palaceName;
    const detailBtn = Array.from(deckDom.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(`Xem chi tiết Cung ${activePalaceName}`),
    ) as HTMLButtonElement;
    expect(detailBtn).toBeDefined();
    act(() => {
      detailBtn.click();
    });
    expect(onOpenDrawer).toHaveBeenCalledWith(2);
  });

  it('isolates SHA-256, Stratum, Axiom Silo, Church-Rosser & classical Hanzi/rarity inside ScholarlyXRayDrawer while keeping default Step3Synthesis clean', () => {
    const profile = DEMO_PRESETS[2]!.profile;
    const bundle = computeFullWebBundle(profile, null, null);
    const st0 = initWebRectificationState(bundle.temporal, 30);
    const vm0 = buildRectificationViewModel(
      st0,
      st0.entropyMillibits,
      true,
      null,
      bundle.temporal.trueSolarTime.shichenBranch,
    );

    const defaultStep3Html = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <Step3Synthesis
            profile={profile}
            bundle={bundle}
            rectification={vm0}
            showScholarlyXRay={false}
            onOpenXRay={() => {}}
            onSelectBranch={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(defaultStep3Html).toContain('Kiểm chứng Học thuật &amp; Cổ thư gốc');
    expect(defaultStep3Html).not.toContain('SHA-256');
    expect(defaultStep3Html).not.toContain('Stratum');
    expect(defaultStep3Html).not.toContain('stratum=');
    expect(defaultStep3Html).not.toContain('Axiom Silo');
    expect(defaultStep3Html).not.toContain('Church-Rosser');

    const xrayDom = mountWithLazyMotion(
      <ScholarlyXRayDrawer
        open={true}
        onClose={() => {}}
        bundle={bundle}
        rectification={vm0}
      />,
    );

    const enrichedChip = bundle.allProvenanceChips.find(
      (c) => Boolean(c.hanziOriginal && c.hanViet && c.rarityPct !== undefined),
    );
    expect(enrichedChip).toBeDefined();

    const xrayText = xrayDom.textContent ?? '';
    expect(xrayText).toContain('SHA-256');
    expect(xrayText).toContain(bundle.chartSha256);
    expect(xrayText).toContain(enrichedChip!.hanziOriginal!);
    expect(xrayText).toContain(enrichedChip!.hanViet!);
    expect(xrayText).toContain(`${enrichedChip!.rarityPct!.toFixed(3)}%`);
  });

  it('maintains WCAG 2.1 AA ARIA structure on TopographicTimeRing, PalaceEditorialSheet, and BaziLiuyaoPanel scrollable regions', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = computeFullWebBundle(profile, null, null);

    const ringDom = mountWithLazyMotion(
      <TopographicTimeRing
        sheet={bundle.activeSheet}
        temporal={bundle.temporal}
        selectedBranch={bundle.activeSheet.menhBranch}
        onSelectBranch={() => {}}
      />,
    );
    const svg = ringDom.querySelector('svg[viewBox="0 0 640 640"]');
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute('role')).toBe('group');
    expect(svg!.querySelectorAll('[role="button"][tabindex="0"]')).toHaveLength(12);

    const sheetDom = mountWithLazyMotion(
      <PalaceEditorialSheet
        profileName={profile.fullName}
        gender={profile.gender}
        sheet={bundle.activeSheet}
        temporal={bundle.temporal}
      />,
    );
    const palaceButtons = sheetDom.querySelectorAll('.laso-palace[role="button"]');
    expect(palaceButtons).toHaveLength(12);
    for (const cell of Array.from(palaceButtons)) {
      expect(cell.getAttribute('aria-label')).toBeNull();
    }

    const baziDom = mountWithLazyMotion(
      <BaziLiuyaoPanel
        bazi={bundle.bazi}
        liuyao={bundle.liuyao}
        castMode="mai-hoa"
        onCastMaiHoa={() => {}}
        onCastThreeCoins={() => {}}
      />,
    );
    const baziRegion = baziDom.querySelector('[role="region"][aria-label="Bảng Tứ Trụ Bát Tự"]');
    expect(baziRegion).not.toBeNull();
    expect(baziRegion!.getAttribute('tabindex')).toBe('0');
  });
});
