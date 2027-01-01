import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { ExecutiveSummaryCard } from '../src/components/ExecutiveSummaryCard';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { MonthlyTransitTimeline } from '../src/components/MonthlyTransitTimeline';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { buildPosterSvgMarkup, RetinaPosterModal } from '../src/components/RetinaPosterModal';
import { SacPhongScrollReader } from '../src/components/SacPhongScrollReader';
import { SavedProfilesModal } from '../src/components/SavedProfilesModal';
import { ScholarlyXRayDrawer } from '../src/components/ScholarlyXRayDrawer';
import { SelectedPalaceDrawer } from '../src/components/SelectedPalaceDrawer';
import { Step2Rectification } from '../src/components/Step2Rectification';
import { Step3Synthesis } from '../src/components/Step3Synthesis';
import { TopographicTimeRing } from '../src/components/TopographicTimeRing';
import { DEMO_PRESETS, parseProfileFromUrl, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

vi.mock('../src/lib/posterFontCss', () => ({
  getEmbeddedPosterFontCss: () => '',
}));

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
    expect(parsedUnmasked!.maskName).toBe(false);
    expect(parsedUnmasked!.profile.fullName).toBe(profile.fullName);
    expect(parsedUnmasked!.profile.birthLocation).toBe(profile.birthLocation);

    const maskedUrl = serializeProfileToUrl(profile, 2, { maskName: true });
    expect(maskedUrl).toContain('#');
    expect(maskedUrl).toContain('mask=1');
    expect(maskedUrl).not.toContain(encodeURIComponent(profile.fullName));

    const parsedMasked = parseProfileFromUrl(maskedUrl);
    expect(parsedMasked).not.toBeNull();
    expect(parsedMasked!.step).toBe(2);
    expect(parsedMasked!.maskName).toBe(true);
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
    const bundle = createMockBundle('saigon-1968');
    const hanoiBundle = createMockBundle('hanoi-hcmc-1996');

    const svgNoFont = buildPosterSvgMarkup(profile, bundle);
    expect(svgNoFont).toContain('<defs>');
    expect(svgNoFont).not.toContain('<style>');
    expect(svgNoFont).toContain('LÁ SỐ TỬ VI 12 CUNG');

    const fakeFontCss =
      "@font-face { font-family: 'LXGW WenKai TC'; src: url(data:font/woff2;base64,AAAA) format('woff2'); }";
    const svgWithFont = buildPosterSvgMarkup(profile, bundle, fakeFontCss, {
      layout: 'traditional',
      maskIdentity: false,
    });
    expect(svgWithFont).toMatch(/<defs>[\s\S]*<style>@font-face[\s\S]*<\/style>[\s\S]*<\/defs>/);
    expect(svgWithFont).toContain('viewBox="0 0 1200 1600"');
    expect(svgWithFont).toContain('M: Miếu · V: Vượng · Đ: Đắc · B: Bình hòa · H: Hãm');
    expect(svgWithFont).toContain('Lịch UTC+8');
    expect(svgWithFont).toContain(profile.fullName);

    const landscapeSvg = buildPosterSvgMarkup(profile, bundle, fakeFontCss, {
      layout: 'traditional',
      orientation: 'landscape',
      theme: 'son-mai',
    });
    expect(landscapeSvg).toContain('viewBox="0 0 1600 1200"');
    expect(landscapeSvg).toContain('#120E0B');

    const topoUnmasked = buildPosterSvgMarkup(DEMO_PRESETS[2]!.profile, hanoiBundle, fakeFontCss, {
      layout: 'topographic',
      maskIdentity: false,
    });
    const tradDaNang = buildPosterSvgMarkup(DEMO_PRESETS[2]!.profile, hanoiBundle, fakeFontCss, {
      layout: 'traditional',
      maskIdentity: false,
    });
    expect(tradDaNang).toContain('Lịch Việt Nam');

    // Verify Bắc Phái VCD isolation (never emits Mượn:)
    const bacPhaiBundle = createMockBundle('saigon-1968');
    bacPhaiBundle.activeSheet = {
      ...bacPhaiBundle.activeSheet,
      silo: 'bac-phai-phi-tinh',
      palacesByBranch: bacPhaiBundle.activeSheet.palacesByBranch.map((p, idx) =>
        idx === 0
          ? { ...p, majorStars: [], voChinhDieu: true, borrowedMajorStars: [{ name: 'Tử Vi', isMajor: true, elementVi: 'Thổ', brightness: 'Miếu', sihuaTransform: null, altSiloSihua: null, isForked: false }] }
          : p,
      ),
    };
    const bacPhaiSvg = buildPosterSvgMarkup(profile, bacPhaiBundle);
    expect(bacPhaiSvg).not.toContain('Mượn:');

    // Verify inner-perimeter sightlines stay strictly within Thiên Bàn [316..884] x [450..1142]
    const lineMatches = [...svgNoFont.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#C83219"/g)];
    expect(lineMatches.length).toBeGreaterThanOrEqual(3);
    for (const lm of lineMatches) {
      for (const xVal of [Number(lm[1]), Number(lm[3])]) {
        expect(xVal).toBeGreaterThanOrEqual(316);
        expect(xVal).toBeLessThanOrEqual(884);
      }
      for (const yVal of [Number(lm[2]), Number(lm[4])]) {
        expect(yVal).toBeGreaterThanOrEqual(450);
        expect(yVal).toBeLessThanOrEqual(1142);
      }
    }

    const maskedTopographic = buildPosterSvgMarkup(profile, bundle, fakeFontCss, {
      layout: 'topographic',
      maskIdentity: true,
    });
    expect(maskedTopographic).toContain('BẢN ĐỒ ĐỊA HÌNH 12 CUNG &amp; TỨ TRỤ');
    expect(maskedTopographic).toContain('Hồ Sơ Ẩn Danh');
    expect(maskedTopographic).toContain('Đã ẩn theo chế độ riêng tư');
    expect(maskedTopographic).not.toContain(profile.fullName);

    const forbiddenPosterTerms = [
      'DE440s',
      'Retina',
      'SHA-256',
      'WGS-84',
      'Vincenty',
      'VN_HISTORICAL',
      'VN_UTC7',
      'CN_UTC8',
    ];
    for (const markup of [svgNoFont, svgWithFont, tradDaNang, topoUnmasked, maskedTopographic]) {
      for (const term of forbiddenPosterTerms) {
        expect(markup).not.toContain(term);
      }
      expect(markup).not.toMatch(/font-family="'JetBrains Mono', monospace"[^>]*font-weight="700"/);
    }
  });

  it('describes a branch assumption without the synthetic noon used to calculate the bundle', () => {
    const profile = parseProfileFromUrl('#name=QA+Synthetic&g=male&y=1990&m=3&d=12&loc=H%C3%A0+N%E1%BB%99i&hmode=UNKNOWN&lock=3&hs=manual&step=3')!.profile;
    const bundle = createMockBundle('saigon-1968');
    bundle.temporal.inputEcho.isoWallClock = '1990-03-12T12:00:00';
    bundle.temporal.trueSolarTime.formattedTime = '11:53:30';
    for (const markup of [
      renderToStaticMarkup(<PrintFullDossier profile={profile} bundle={bundle} />),
      buildPosterSvgMarkup(profile, bundle, '', { layout: 'traditional' }),
      buildPosterSvgMarkup(profile, bundle, '', { layout: 'topographic' }),
    ]) {
      expect(markup).toContain('Khung giờ Mão');
      expect(markup).toContain('05:00 – 07:00');
      expect(markup).toContain('tự chọn');
      expect(markup).not.toMatch(/12:00:00|11:53:30/);
    }
    const anonymous = buildPosterSvgMarkup(profile, bundle, '', { maskIdentity: true });
    expect(anonymous).not.toMatch(/QA Synthetic|1990-03-12|12:00:00|11:53:30/);
  });

  it('renders ExecutiveSummaryCard & 12-month MonthlyTransitTimeline with interactive month switching', async () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');

    const execHtml = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <ExecutiveSummaryCard profile={profile} bundle={bundle} />
      </LazyMotion>,
    );
    expect(execHtml).toContain('TÓM TẮT NHANH · ĐỌC TRONG 1 PHÚT');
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
    const bundle = createMockBundle('saigon-1968');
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
    const bundle = createMockBundle('hanoi-hcmc-1996');
    const vm0 = createMockRectification('HOSPITAL_VERIFIED', 'EXACT_TIME');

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
    const bundle = createMockBundle('saigon-1968');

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
    expect(svg!.querySelectorAll('[role="button"]')).toHaveLength(12);
    expect(svg!.querySelectorAll('[role="button"][tabindex="0"]')).toHaveLength(1);
    expect(svg!.querySelectorAll('[role="button"][tabindex="-1"]')).toHaveLength(11);
    expect(ringDom.innerHTML).toContain('var(--bg-elevated)');
    expect(ringDom.innerHTML).toContain('var(--bg-surface)');
    expect(ringDom.innerHTML).toContain('var(--bg-canvas)');
    expect(ringDom.innerHTML).toContain('var(--astral-gold)');
    for (const darkHex of ['#2C221B', '#1A1410', '#120E0B', '#D8B365']) {
      expect(ringDom.innerHTML).not.toContain(darkHex);
    }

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
    const tabZeroCount = Array.from(palaceButtons).filter(
      (cell) => cell.getAttribute('tabindex') === '0',
    ).length;
    const tabNegOneCount = Array.from(palaceButtons).filter(
      (cell) => cell.getAttribute('tabindex') === '-1',
    ).length;
    expect(tabZeroCount).toBe(1);
    expect(tabNegOneCount).toBe(11);
    for (const cell of Array.from(palaceButtons)) {
      expect(cell.getAttribute('aria-label')).toMatch(/^Cung\s+/);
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
    const baziText = baziDom.textContent ?? '';
    expect(baziText).toContain('Trường Sinh:');
    expect(baziText).toContain('Bệnh');
    expect(baziText).toContain('Phù Ức Cân Bằng');
    expect(baziText).toContain('Dụng Thần: Thủy');
    expect(baziText).toContain('Hỷ Thần: Kim');
    expect(baziText).toContain('Hỏa, Mộc');
    expect(baziText).toContain('Mậu Thân');
    expect(baziText).toContain('Bính Dần');
    expect(baziText).toContain('1971-07-25');
    expect(baziText).toContain('1971–1980');
    expect(baziText).toContain('Thiên Thượng Hỏa');
    expect(baziText).toContain('Văn Xương');
    expect(baziText).toContain('Khôi Cương');
  });

  it('renders INVARIANT_INTERSECTION cleanly across Step2Rectification & Step3Synthesis without duplicate reset CTA or arbitrary-hour claims', () => {
    const unknownProfile = {
      ...DEMO_PRESETS[0]!.profile,
      hourCertaintyMode: 'UNKNOWN' as const,
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
    };
    const finalVm = createMockRectification('INVARIANT_INTERSECTION', 'UNKNOWN');
    const invBundle = createMockBundle('saigon-1968', { invariantIntersection: true });

    const step2Html = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <Step2Rectification
            rectification={finalVm}
            userAge={58}
            birthInputBranch={0}
            hourCertaintyMode="UNKNOWN"
            onAnswerQuestion={() => {}}
            onConfirmHospitalHour={() => {}}
            onManualLockBranch={() => {}}
            onResetRectification={() => {}}
            onProceedStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(step2Html).toContain('Chưa đủ căn cứ để chọn giờ sinh');
    expect(step2Html).toContain('Đã xong');
    expect(step2Html).not.toContain('Đặt lại câu trả lời');

    const step3Html = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <Step3Synthesis
            profile={unknownProfile}
            bundle={invBundle}
            rectification={finalVm}
            showScholarlyXRay={false}
            onOpenXRay={() => {}}
            onSelectBranch={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    const noticeIdx = step3Html.indexOf('Đang hiển thị các điểm chung chắc chắn');
    const execIdx = step3Html.indexOf('TÓM TẮT NHANH · ĐỌC TRONG 1 PHÚT');
    expect(noticeIdx).toBeGreaterThan(-1);
    expect(execIdx).toBeGreaterThan(noticeIdx);
    expect(step3Html).toContain(`${invBundle.allProvenanceChips.length} nhận định chung`);
    expect(invBundle.allProvenanceChips.some((c) => c.nodeId === 'CORE-PHUTHE-01')).toBe(false);
  });

  it('renders > 6 Cát and > 6 Hung minor stars without truncation or seam-pill overlap in both poster layouts', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    const denseMinorStars = [
      // 10 Cát stars
      { name: 'Tả Phụ', isMajor: false, elementVi: 'Thổ' as const, brightness: 'Đắc', sihuaTransform: null },
      { name: 'Hữu Bật', isMajor: false, elementVi: 'Thủy' as const, brightness: 'Miếu', sihuaTransform: null },
      { name: 'Văn Xương', isMajor: false, elementVi: 'Kim' as const, brightness: 'Đắc', sihuaTransform: 'Hóa Khoa' as const },
      { name: 'Văn Khúc', isMajor: false, elementVi: 'Thủy' as const, brightness: 'Đắc', sihuaTransform: null },
      { name: 'Thiên Khôi', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Vượng', sihuaTransform: null },
      { name: 'Thiên Việt', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Vượng', sihuaTransform: null },
      { name: 'Lộc Tồn', isMajor: false, elementVi: 'Thổ' as const, brightness: 'Miếu', sihuaTransform: 'Hóa Lộc' as const },
      { name: 'Thiên Mã', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Đắc', sihuaTransform: null },
      { name: 'Quốc Ấn', isMajor: false, elementVi: 'Thổ' as const, brightness: null, sihuaTransform: null },
      { name: 'Địa Giải', isMajor: false, elementVi: 'Thổ' as const, brightness: null, sihuaTransform: null },
      // 8 Hung stars
      { name: 'Kình Dương', isMajor: false, elementVi: 'Kim' as const, brightness: 'Hãm', sihuaTransform: null },
      { name: 'Đà La', isMajor: false, elementVi: 'Kim' as const, brightness: 'Hãm', sihuaTransform: null },
      { name: 'Hỏa Tinh', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Đắc', sihuaTransform: null },
      { name: 'Linh Tinh', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Đắc', sihuaTransform: null },
      { name: 'Địa Không', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Hãm', sihuaTransform: null },
      { name: 'Địa Kiếp', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Hãm', sihuaTransform: null },
      { name: 'Phá Toái', isMajor: false, elementVi: 'Hỏa' as const, brightness: null, sihuaTransform: null },
      { name: 'Lưu Hà', isMajor: false, elementVi: 'Thủy' as const, brightness: null, sihuaTransform: null },
    ];

    // Apply dense stars to both Tý (branchIndex 0, seam-pill cell) and Dần (branchIndex 2, Mệnh)
    for (const bIdx of [0, 2]) {
      bundle.activeSheet.palacesByBranch[bIdx] = {
        ...bundle.activeSheet.palacesByBranch[bIdx]!,
        minorStars: denseMinorStars,
      };
    }

    const tradSvg = buildPosterSvgMarkup(profile, bundle, '', { layout: 'traditional' });
    const topoSvg = buildPosterSvgMarkup(profile, bundle, '', { layout: 'topographic' });

    for (const star of denseMinorStars) {
      expect(tradSvg).toContain(star.name);
      expect(topoSvg).toContain(star.name);
    }
    expect(tradSvg).not.toMatch(/font-family="'JetBrains Mono', monospace"[^>]*font-weight="700"/);
    expect(topoSvg).not.toMatch(/font-family="'JetBrains Mono', monospace"[^>]*font-weight="700"/);

    // Inspect cell 0 (Tý: col=3, row=4 -> portrait translate(600, 1142)) for clear band y <= 304 and non-overlapping (x, y)
    const tyCellMatch = tradSvg.match(/<g transform="translate\(600, 1142\)">([\s\S]*?)<\/g>/);
    expect(tyCellMatch).not.toBeNull();
    const tyCellMarkup = tyCellMatch![1]!;
    const coords = new Set<string>();
    const textRegex = /<text x="([\d.]+)" y="([\d.]+)"[^>]*font-family="'Be Vietnam Pro'[^"]*"[^>]*>([^<]+)<\/text>/g;
    let mMatch: RegExpExecArray | null;
    let minorStarCountInCell0 = 0;
    while ((mMatch = textRegex.exec(tyCellMarkup)) !== null) {
      const x = Number(mMatch[1]);
      const y = Number(mMatch[2]);
      const label = mMatch[3]!;
      // Minor stars start at y >= 118 and must stay above the footer (y <= 304)
      if (y >= 115 && y <= 310) {
        minorStarCountInCell0++;
        expect(y).toBeLessThanOrEqual(304);
        const key = `${x.toFixed(1)},${y.toFixed(1)}`;
        expect(coords.has(key)).toBe(false);
        coords.add(key);
        expect(label).not.toContain('…');
      }
    }
    expect(minorStarCountInCell0).toBeGreaterThanOrEqual(denseMinorStars.length);
  });

  it('synchronizes SacPhongScrollReader theme with controlled props and uses var(--backdrop-scrim) across modals', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    const rectVm = createMockRectification('HOSPITAL_VERIFIED', 'EXACT_TIME');
    const onThemeChange = vi.fn();

    const readerDom = mountWithLazyMotion(
      <SacPhongScrollReader
        profile={profile}
        bundle={bundle}
        rectification={rectVm}
        selectedBranch={bundle.activeSheet.menhBranch}
        onSelectBranch={() => {}}
        scrollTheme="hoang-giay"
        onChangeScrollTheme={onThemeChange}
      />,
    );

    const shell = readerDom.querySelector('.vm-sac-phong-shell');
    expect(shell?.getAttribute('data-scroll-theme')).toBe('hoang-giay');
    // Theme switching is deduplicated to the global header (no duplicate inner theme buttons in Realm IV)
    const duplicateLightBtn = Array.from(readerDom.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Hoàng Giấy Sáng'),
    );
    const duplicateDarkBtn = Array.from(readerDom.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Sơn Mài Đêm'),
    );
    expect(duplicateLightBtn).toBeUndefined();
    expect(duplicateDarkBtn).toBeUndefined();

    const darkReaderDom = mountWithLazyMotion(
      <SacPhongScrollReader
        profile={profile}
        bundle={bundle}
        rectification={rectVm}
        selectedBranch={bundle.activeSheet.menhBranch}
        onSelectBranch={() => {}}
        scrollTheme="son-mai"
        onChangeScrollTheme={onThemeChange}
      />,
    );
    expect(darkReaderDom.querySelector('.vm-sac-phong-shell')?.getAttribute('data-scroll-theme')).toBe('son-mai');

    const posterDom = mountWithLazyMotion(
      <RetinaPosterModal isOpen={true} profile={profile} bundle={bundle} onClose={() => {}} />,
    );
    expect(posterDom.innerHTML).toContain('var(--backdrop-scrim)');
    expect(posterDom.innerHTML).not.toContain('rgba(21, 24, 30');

    const savedDom = mountWithLazyMotion(
      <SavedProfilesModal
        isOpen={true}
        savedProfiles={[]}
        currentProfile={profile}
        onSaveCurrent={() => {}}
        onLoadProfile={() => {}}
        onDeleteProfile={() => {}}
        onClose={() => {}}
      />,
    );
    expect(savedDom.innerHTML).toContain('var(--backdrop-scrim)');
    expect(savedDom.innerHTML).not.toContain('rgba(21, 24, 30');
  });

  it('spaces Topographic poster minor-star lines at >= 15px without footer overlap and handles > 195-char extreme density', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    const extremeMinorStars = [
      'Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt',
      'Lộc Tồn', 'Thiên Mã', 'Quốc Ấn', 'Địa Giải', 'Kình Dương', 'Đà La',
      'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Phá Toái', 'Lưu Hà',
      'Thiên Quan', 'Thiên Phúc', 'Long Trì', 'Phượng Các', 'Đào Hoa', 'Hồng Loan',
    ].map((name) => ({
      name,
      isMajor: false,
      elementVi: 'Thổ' as const,
      brightness: null,
      sihuaTransform: null,
    }));

    bundle.activeSheet.palacesByBranch[0] = {
      ...bundle.activeSheet.palacesByBranch[0]!,
      minorStars: extremeMinorStars.slice(0, 18),
    };
    bundle.activeSheet.palacesByBranch[2] = {
      ...bundle.activeSheet.palacesByBranch[2]!,
      minorStars: extremeMinorStars,
    };

    const topoSvg = buildPosterSvgMarkup(profile, bundle, '', { layout: 'topographic' });
    for (const st of extremeMinorStars) {
      expect(topoSvg).toContain(st.name);
    }

    // Inspect palace 0 (18 stars: <= 195 chars -> 3 lines at y=69, 84, 99)
    const palace0Match = topoSvg.match(/<g transform="translate\(740, 198\)">([\s\S]*?)<\/g>/);
    expect(palace0Match).not.toBeNull();
    const ys0 = Array.from(palace0Match![1]!.matchAll(/<text x="14" y="([\d.]+)"[^>]*font-family="'Be Vietnam Pro'[^"]*"/g))
      .map((m) => Number(m[1]))
      .filter((y) => y > 55 && y < 115);
    expect(ys0).toEqual([69, 84, 99]);

    // Inspect palace 2 (24 stars: > 220 chars -> stays strictly above footer y=120)
    const palace2Match = topoSvg.match(/<g transform="translate\(740, 338\)">([\s\S]*?)<\/g>/);
    expect(palace2Match).not.toBeNull();
    const ys2 = Array.from(palace2Match![1]!.matchAll(/<text x="14" y="([\d.]+)"[^>]*font-family="'Be Vietnam Pro'[^"]*"/g))
      .map((m) => Number(m[1]))
      .filter((y) => y > 55 && y < 115);
    expect(ys2.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...ys2)).toBeLessThanOrEqual(105);
  });

  it('renders Vòng Bác Sỹ Cát/Hung split, Th.1..Th.12, ĐV/LN roles, Âm Dương lý, Mệnh-Cục, and Lai Nhân Cung on PalaceEditorialSheet', () => {
    const bundle = createMockBundle('saigon-1968');
    const sheet = {
      ...bundle.activeSheet,
      yinYangLabelVi: 'Dương Nam',
      amDuongLyVi: 'Âm Dương Nghịch Lý',
      menhCucRelationVi: 'Mệnh Thổ sinh Cục Kim',
      laiNhanCung: {
        stemIndex: 2,
        stemVi: 'Bính',
        primaryBranchIndex: 8,
        primaryBranchVi: 'Thân',
        primaryPalaceName: 'Phụ Mẫu',
        allMatchingBranches: [8],
      },
      palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) =>
        p.branchIndex === 2
          ? {
              ...p,
              bacSyLabel: 'Thanh Long',
              minorStars: [
                ...p.minorStars,
                { name: 'Thanh Long', isMajor: false, elementVi: 'Thủy' as const, brightness: null, sihuaTransform: null },
                { name: 'Đại Hao', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Đắc', sihuaTransform: null },
              ],
            }
          : p,
      ),
    };

    const namPhaiHtml = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <PalaceEditorialSheet
          profileName="Nguyễn Thế"
          gender="male"
          sheet={sheet}
          temporal={bundle.temporal}
          activeSilo="nam-phai"
          targetYear={2026}
          defaultShowDvOverlay={true}
          defaultShowLnOverlay={true}
        />
      </LazyMotion>,
    );
    expect(namPhaiHtml).toContain('Dương Nam (Âm Dương Nghịch Lý)');
    expect(namPhaiHtml).toContain('Mệnh Thổ sinh Cục Kim');
    expect(namPhaiHtml).toContain('Thanh Long');
    expect(namPhaiHtml.replace(/<[^>]+>/g, '')).toContain('Đại Hao (Đắc)');
    expect(namPhaiHtml).toContain('Tháng 1');
    expect(namPhaiHtml).toContain('Tháng 12');
    expect(namPhaiHtml).toContain('ĐV.Mệnh');
    expect(namPhaiHtml).toContain('LN.Mệnh');
    expect(namPhaiHtml).toContain('L.Lộc');
    expect(namPhaiHtml).not.toContain('Lai Nhân Cung');

    const phiTinhHtml = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <PalaceEditorialSheet
          profileName="Nguyễn Thế"
          gender="male"
          sheet={{ ...sheet, silo: 'bac-phai-phi-tinh', siloLabelVi: 'Bắc Phái Phi Tinh' }}
          temporal={bundle.temporal}
          activeSilo="bac-phai-phi-tinh"
          targetYear={2026}
        />
      </LazyMotion>,
    );
    expect(phiTinhHtml).toContain('Phụ Mẫu (B.Thân)');
    expect(phiTinhHtml).toContain('Lai Nhân Cung');
    expect(phiTinhHtml).not.toContain('Thanh Long');
    expect(phiTinhHtml.replace(/<[^>]+>/g, '')).not.toContain('Đại Hao (Đắc)');
  });

  it('re-enables pointer-events: auto on .vm-preset-strip and .vm-callout inside .vm-ui-layer and keeps .vm-donate- absent (Pure MIT)', () => {
    const cssText = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    const pointerRuleMatch = cssText.match(/\.vm-ui-layer\s+header[\s\S]*?\{[\s\S]*?pointer-events:\s*auto;/);
    expect(pointerRuleMatch).not.toBeNull();
    expect(pointerRuleMatch![0]).toContain('.vm-ui-layer .vm-preset-strip');
    expect(pointerRuleMatch![0]).toContain('.vm-ui-layer .vm-callout');
    expect(cssText).not.toContain('.vm-donate-');
  });
});
