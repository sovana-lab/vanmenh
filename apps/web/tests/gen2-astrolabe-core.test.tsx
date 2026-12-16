import { cleanup, render } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CenterThienBan } from '../src/components/palace-editorial/CenterThienBan';
import { PalaceCell } from '../src/components/palace-editorial/PalaceCell';
import { PalaceSightlineOverlay } from '../src/components/palace-editorial/PalaceSightlineOverlay';
import {
  computeSightlineData,
  formatThienBanSiloLabel,
  getCellBridgeAnchor,
  isCoreOverviewAuxStar,
  sihuaBadgeClass,
  sihuaBadgeStyle,
  type PhiArrowPathItem,
} from '../src/components/palace-editorial/palaceGeometry';
import type { WebStarViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeStar(
  name: string,
  overrides: Partial<WebStarViewModel> = {},
): WebStarViewModel {
  return {
    name,
    isMajor: false,
    elementVi: 'Thổ',
    brightness: null,
    sihuaTransform: null,
    ...overrides,
  };
}

describe('Gen-2 Astrolabe Core — Sightlines, Diacritics, Core Auxiliaries & Seal Tokens', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('CenterThienBan renders full Vietnamese diacritics and translucent .laso-thienban-scrim with transparent outer container', () => {
    const bundle = createMockBundle('saigon-1968');
    const sheetWithMissingDiacritic = {
      ...bundle.activeSheet,
      siloLabelVi: 'Tư Vi Nam Phái (Việt Nam)',
    };

    const { container } = render(
      <CenterThienBan
        profileName="Nguyễn Thanh Thế"
        gender="male"
        sheet={sheetWithMissingDiacritic}
        temporal={bundle.temporal}
        effectiveSilo="nam-phai"
        isPhiTinh={false}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={sheetWithMissingDiacritic.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );

    const kicker = container.querySelector('.vm-section-index');
    expect(kicker?.textContent?.trim()).toBe('LÁ SỐ 12 CUNG · TỬ VI NAM PHÁI (VIỆT NAM)');
    expect(formatThienBanSiloLabel('Tử Vi Nam Phái (Việt Nam)')).toBe('TỬ VI NAM PHÁI (VIỆT NAM)');

    const outerCenter = container.querySelector<HTMLElement>('.laso-center');
    const outerContent = container.querySelector<HTMLElement>('.laso-center-content');
    expect(outerCenter?.style.background).toBe('');
    expect(outerContent?.style.background).toBe('');

    const desktopScrim = container.querySelector('.laso-center-desktop-wrap');
    const mobileScrim = container.querySelector('.laso-center-mobile-summary');
    expect(desktopScrim?.classList.contains('laso-thienban-scrim')).toBe(true);
    expect(mobileScrim?.classList.contains('laso-thienban-scrim')).toBe(true);
  });

  it('PalaceSightlineOverlay applies tuned stroke opacities and honors reduced motion via prop and matchMedia', () => {
    const sightlineData = computeSightlineData(2);
    const phiArrowPaths: PhiArrowPathItem[] = [
      { key: 'in-ky', kind: 'IN', transform: 'Hóa Kỵ', d: 'M 10 10 Q 50 50 90 90', label: 'Kỵ nhập' },
      { key: 'out-loc', kind: 'OUT', transform: 'Hóa Lộc', d: 'M 90 10 Q 50 50 10 90', label: 'Lộc xuất' },
    ];

    const { container, rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <PalaceSightlineOverlay
          activeBranch={2}
          isPhiTinh={false}
          shouldReduceMotion={false}
          sightlineData={sightlineData}
          phiArrowPaths={phiArrowPaths}
          gridSize={{ w: 400, h: 400 }}
        />
      </LazyMotion>,
    );

    const svg = container.querySelector('[data-testid="laso-sightlines"]')!;
    expect(svg.getAttribute('data-reduced-motion')).toBe('false');
    expect(svg.getAttribute('data-phi-tinh')).toBe('false');
    expect(svg.querySelector('g')?.classList.contains('laso-sightline-enter')).toBe(true);
    const tamHop1 = svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-1"]')!;
    const tamHop2 = svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-2"]')!;
    const tamHopChord = svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-chord"]')!;
    const xungChieu = svg.querySelector<SVGPathElement>('[data-sightline="xung-chieu"]')!;
    const nhiHop = svg.querySelector<SVGPathElement>('[data-sightline="nhi-hop"]')!;

    expect(tamHop1.getAttribute('stroke')).toBe('var(--sightline-tamhop-stroke)');
    expect(tamHop2.getAttribute('stroke')).toBe('var(--sightline-tamhop-stroke)');
    expect(tamHopChord.getAttribute('stroke')).toBe('var(--sightline-tamhop-stroke)');
    expect(xungChieu.getAttribute('stroke')).toBe('var(--sightline-xung-stroke)');
    expect(nhiHop.getAttribute('stroke')).toBe('var(--sightline-nhihop-stroke)');

    expect(tamHop1.style.strokeOpacity).toBe('var(--sightline-tamhop-opacity)');
    expect(tamHop2.style.strokeOpacity).toBe('var(--sightline-tamhop-opacity)');
    expect(tamHopChord.style.strokeOpacity).toBe('var(--sightline-tamhop-chord-opacity)');
    expect(xungChieu.style.strokeOpacity).toBe('var(--sightline-xung-opacity)');
    expect(nhiHop.style.strokeOpacity).toBe('var(--sightline-nhihop-opacity)');

    // Reduced motion via prop + Phi Tinh arrow opacity & seal-grade Kỵ color
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceSightlineOverlay
            activeBranch={2}
            isPhiTinh={true}
            shouldReduceMotion={true}
            sightlineData={sightlineData}
            phiArrowPaths={phiArrowPaths}
            gridSize={{ w: 400, h: 400 }}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const reducedSvg = container.querySelector('[data-testid="laso-sightlines"]')!;
    expect(reducedSvg.getAttribute('data-reduced-motion')).toBe('true');
    expect(reducedSvg.querySelector('g')?.classList.contains('laso-sightline-enter')).toBe(false);

    const phiSvg = container.querySelector('[data-testid="laso-phi-tinh-arrows"]')!;
    expect(phiSvg.getAttribute('data-reduced-motion')).toBe('true');
    const kyArrow = phiSvg.querySelector('[data-phi-transform="Hóa Kỵ"]');
    const locArrow = phiSvg.querySelector('[data-phi-transform="Hóa Lộc"]');
    expect(kyArrow?.getAttribute('stroke-opacity')).toBe('0.72');
    expect(kyArrow?.getAttribute('stroke')).toBe('var(--sihua-ky-ink, var(--ink-deep))');
    expect(locArrow?.getAttribute('stroke-opacity')).toBe('0.56');

    // Reduced motion via matchMedia even when prop is false
    cleanup();
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const { container: mqContainer } = render(
      <LazyMotion features={domAnimation} strict>
        <PalaceSightlineOverlay
          activeBranch={2}
          isPhiTinh={false}
          shouldReduceMotion={false}
          sightlineData={sightlineData}
          phiArrowPaths={[]}
          gridSize={{ w: 400, h: 400 }}
        />
      </LazyMotion>,
    );
    expect(mqContainer.querySelector('[data-testid="laso-sightlines"]')?.getAttribute('data-reduced-motion')).toBe('true');
  });

  it('sihuaBadgeStyle uses seal-grade --sihua-* CSS custom properties and never uses --ink-deep for Hóa Kỵ', () => {
    expect(sihuaBadgeStyle('Hóa Lộc')).toEqual({
      background: 'var(--sihua-loc-bg)',
      color: 'var(--sihua-loc-ink)',
      border: '1px solid var(--sihua-loc-border)',
    });
    expect(sihuaBadgeStyle('Hóa Quyền')).toEqual({
      background: 'var(--sihua-quyen-bg)',
      color: 'var(--sihua-quyen-ink)',
      border: '1px solid var(--sihua-quyen-border)',
    });
    expect(sihuaBadgeStyle('Hóa Khoa')).toEqual({
      background: 'var(--sihua-khoa-bg)',
      color: 'var(--sihua-khoa-ink)',
      border: '1px solid var(--sihua-khoa-border)',
    });

    const kyStyle = sihuaBadgeStyle('Hóa Kỵ');
    expect(kyStyle).toEqual({
      background: 'var(--sihua-ky-bg)',
      color: 'var(--sihua-ky-ink)',
      border: '1px solid var(--sihua-ky-border)',
    });
    expect(String(kyStyle.background)).not.toContain('--ink-deep');
    expect(String(kyStyle.border)).not.toContain('--ink-deep');

    expect(sihuaBadgeClass('Hóa Lộc')).toBe('is-loc');
    expect(sihuaBadgeClass('Hóa Quyền')).toBe('is-quyen');
    expect(sihuaBadgeClass('Hóa Khoa')).toBe('is-khoa');
    expect(sihuaBadgeClass('Hóa Kỵ')).toBe('is-ky');
  });

  it('PalaceCell surfaces core classical auxiliary stars + Tứ Hóa in overview mode, omits orphan footer hairline, and renders unified TUẦN/TRIỆT seals', () => {
    const bundle = createMockBundle('saigon-1968');
    const basePalace = bundle.activeSheet.palacesByBranch[2]!; // Dần
    const enrichedPalace = {
      ...basePalace,
      tuanTrung: true,
      trietLo: false,
      trangSinhLabel: 'Đế Vượng',
      minorStars: [
        // Lục Cát & variants
        makeStar('Tả Phù'),
        makeStar('Hữu Bật'),
        makeStar('Văn Xương'),
        makeStar('Văn Khúc'),
        makeStar('Thiên Khôi'),
        makeStar('Thiên Việt'),
        // Lục Sát & variants
        makeStar('Kình Dương'),
        makeStar('Đà La'),
        makeStar('Hoả Tinh'),
        makeStar('Linh Tinh'),
        makeStar('Địa Không'),
        makeStar('Địa Kiếp'),
        // Key auxiliaries
        makeStar('Lộc Tồn'),
        makeStar('Thiên Mã'),
        makeStar('Đào Hoa'),
        makeStar('Hồng Loan'),
        makeStar('Cô Thần'),
        makeStar('Quả Tú'),
        // Non-core star WITH Tứ Hóa -> MUST appear in overview
        makeStar('Thiên Hình', { sihuaTransform: 'Hóa Kỵ' }),
        // Non-core stars WITHOUT Tứ Hóa -> MUST stay hidden in overview, visible in showAllStars
        makeStar('Bác Sỹ'),
        makeStar('Lực Sĩ'),
        makeStar('Thiên Trù'),
      ],
    };

    const tuanAnchor = getCellBridgeAnchor(2); // hostBranch 3
    const trietAnchor = getCellBridgeAnchor(4); // hostBranch 5
    const ownHostAnchor = { ...tuanAnchor, hostBranch: enrichedPalace.branchIndex };

    const { container, rerender } = render(
      <PalaceCell
        palace={enrichedPalace}
        sheet={bundle.activeSheet}
        activeBranch={enrichedPalace.branchIndex}
        tamPhuongBranches={new Set([enrichedPalace.branchIndex])}
        scoreObj={{
          branchIndex: enrichedPalace.branchIndex,
          branchVi: enrichedPalace.branchVi,
          palaceName: enrichedPalace.palaceName,
          score: 78,
          tierVi: 'Đại Cát',
          isVoChinhDieu: false,
          effectiveMajorStars: ['Tử Vi'],
          catStars: ['Tả Phù'],
          satStars: ['Kình Dương'],
          externalSupports: [],
          externalPressures: [],
          tuanTrietFlags: ['Tuần'],
          summaryVi: 'Tốt',
        }}
        isPhiTinh={false}
        showDualDiff={false}
        showAllStars={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        showBorrowedVcdStars={false}
        effectiveDaiHanBranch={null}
        eastAsianAge={30}
        luuNienBranch={0}
        effectiveTargetYear={2026}
        dvSihuaTags={[]}
        lnSihuaTags={[]}
        sameTuanTriet={false}
        tuanBridgeAnchor={ownHostAnchor}
        trietBridgeAnchor={trietAnchor}
        seamAnchors={[ownHostAnchor, trietAnchor]}
        onSelectPalace={vi.fn()}
        onPreviewBranch={vi.fn()}
      />,
    );

    // Core auxiliary matching helper covers both Tả Phụ and Tả Phù
    expect(isCoreOverviewAuxStar('Tả Phụ')).toBe(true);
    expect(isCoreOverviewAuxStar('Tả Phù')).toBe(true);
    expect(isCoreOverviewAuxStar('Bác Sỹ')).toBe(false);

    const minorText = container.querySelector('.laso-minor-stars')?.textContent ?? '';
    for (const coreStar of [
      'Tả Phù',
      'Hữu Bật',
      'Văn Xương',
      'Văn Khúc',
      'Thiên Khôi',
      'Thiên Việt',
      'Kình Dương',
      'Đà La',
      'Hoả Tinh',
      'Linh Tinh',
      'Địa Không',
      'Địa Kiếp',
      'Lộc Tồn',
      'Thiên Mã',
      'Đào Hoa',
      'Hồng Loan',
      'Cô Thần',
      'Quả Tú',
      'Thiên Hình',
    ]) {
      expect(minorText).toContain(coreStar);
    }
    expect(minorText).not.toContain('Bác Sỹ');
    expect(minorText).not.toContain('Lực Sĩ');
    expect(minorText).not.toContain('Thiên Trù');

    // Hoả Tinh goes into hung column
    const hungText = container.querySelector('.laso-minor-col-hung')?.textContent ?? '';
    expect(hungText).toContain('Hoả Tinh');
    expect(hungText).toContain('Thiên Hình');

    // Seal-grade Kỵ pill class & CSS var
    const kyPill = container.querySelector<HTMLElement>('.laso-sihua-pill.is-ky');
    expect(kyPill).toBeTruthy();
    expect(kyPill?.style.background).toBe('var(--sihua-ky-bg)');

    // No orphan horizontal bottom hairline when footer row has no content in overview mode
    expect(container.querySelector('.laso-palace-foot')).toBeNull();

    // Unified TUẦN seal class
    const tuanSeal = container.querySelector('.laso-seam-bridge .tuan-triet-pill');
    expect(tuanSeal?.classList.contains('tuan')).toBe(true);
    expect(tuanSeal?.textContent?.trim()).toBe('TUẦN');

    // Selected palace & calm tier bar (no inline opacity overriding CSS hover/selected rule)
    const palaceEl = container.querySelector<HTMLElement>('.laso-palace');
    const tierBar = container.querySelector<HTMLElement>('.laso-palace-tier-bar');
    expect(palaceEl?.classList.contains('selected')).toBe(true);
    expect(tierBar).toBeTruthy();
    expect(tierBar?.style.opacity).toBe('');

    // When showAllStars=true, full catalog + Tràng Sinh footer appear, and combined seam uses .both
    rerender(
      <PalaceCell
        palace={enrichedPalace}
        sheet={bundle.activeSheet}
        activeBranch={enrichedPalace.branchIndex}
        tamPhuongBranches={new Set([enrichedPalace.branchIndex])}
        isPhiTinh={false}
        showDualDiff={false}
        showAllStars={true}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        showBorrowedVcdStars={false}
        effectiveDaiHanBranch={null}
        eastAsianAge={30}
        luuNienBranch={0}
        effectiveTargetYear={2026}
        dvSihuaTags={[]}
        lnSihuaTags={[]}
        sameTuanTriet={true}
        tuanBridgeAnchor={ownHostAnchor}
        trietBridgeAnchor={ownHostAnchor}
        seamAnchors={[ownHostAnchor]}
        onSelectPalace={vi.fn()}
        onPreviewBranch={vi.fn()}
      />,
    );

    const fullMinorText = container.querySelector('.laso-minor-stars')?.textContent ?? '';
    expect(fullMinorText).toContain('Bác Sỹ');
    expect(fullMinorText).toContain('Lực Sĩ');
    expect(fullMinorText).toContain('Thiên Trù');

    const foot = container.querySelector('.laso-palace-foot');
    expect(foot).not.toBeNull();
    expect(foot?.textContent).toContain('Đế Vượng');

    const bothSeal = container.querySelector('.laso-seam-bridge .tuan-triet-pill');
    expect(bothSeal?.classList.contains('both')).toBe(true);
    expect(bothSeal?.textContent?.trim()).toBe('TUẦN · TRIỆT');
  });
});
