/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { DualLayerPalaceSheet } from '../src/components/palace-editorial/DualLayerPalaceSheet';
import { PalaceCell } from '../src/components/palace-editorial/PalaceCell';
import {
  deriveAnnualPulseVi,
  deriveClassicalPalaceProfile,
  formatClassicalTierLabel,
  getCellBridgeAnchor,
} from '../src/components/palace-editorial/palaceGeometry';
import { PalaceDetailContent } from '../src/components/studio/PalaceDetailContent';
import type { WebExpertPalaceScore } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

function stubViewport(isDesktop: boolean) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: isDesktop ? 1280 : 360,
  });
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('min-width') ? isDesktop : false,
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

function makeSyntheticPalaceScore(
  overrides: Partial<WebExpertPalaceScore> = {},
): WebExpertPalaceScore {
  return {
    branchIndex: 5,
    branchVi: 'Tỵ',
    palaceName: 'Phu Thê',
    score: 72,
    tierVi: 'Thuận Lợi',
    annualYear: 2026,
    annualDelta: 3,
    annualScore: 75,
    isVoChinhDieu: false,
    effectiveMajorStars: ['Thiên Tướng (Đắc)'],
    catStars: ['Lộc Tồn', 'Văn Khúc', 'Hồng Loan'],
    satStars: ['Đẩu Quân'],
    externalSupports: ['Đối Hợi: Hữu Bật'],
    externalPressures: [],
    tuanTrietFlags: ['Triệt'],
    summaryVi: 'Thiên Tướng đắc địa hội cát tinh, gặp Triệt nên chín chậm nhưng bền.',
    annualBreakdown: {
      lnSihua: 2,
      dhSihua: 0,
      luuDongTinh: 1,
      hanPalaceHit: 0,
      labelVi: '+3 · Năm 2026 Thuận khí',
      triggersVi: ['Lưu Lộc Tồn', 'LN Hóa Lộc'],
    },
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Track SC-2 — Classical 2-Axis Palace UI (Zero /100 across 4×4 Cell, Mobile Deck & Drawers)', () => {
  it('1. deriveClassicalPalaceProfile & deriveAnnualPulseVi gracefully derive 2-axis profile from legacy mocks and honor explicit classicalProfile', () => {
    // 5-level annual pulse derivation
    expect(deriveAnnualPulseVi(6)).toBe('Vượng khí');
    expect(deriveAnnualPulseVi(5)).toBe('Vượng khí');
    expect(deriveAnnualPulseVi(3)).toBe('Thuận nhịp');
    expect(deriveAnnualPulseVi(1)).toBe('Thuận nhịp');
    expect(deriveAnnualPulseVi(0)).toBe('Bình hòa');
    expect(deriveAnnualPulseVi(undefined)).toBe('Bình hòa');
    expect(deriveAnnualPulseVi(-2)).toBe('Chậm lại');
    expect(deriveAnnualPulseVi(-4)).toBe('Chậm lại');
    expect(deriveAnnualPulseVi(-5)).toBe('Áp lực cao');
    expect(deriveAnnualPulseVi(-9)).toBe('Áp lực cao');

    // Calm tier display label mapping (maps alarmist 'Báo Động' -> 'Có Thử Thách')
    expect(formatClassicalTierLabel('Đại Cát')).toBe('Đại Cát');
    expect(formatClassicalTierLabel('Thuận Lợi')).toBe('Thuận Lợi');
    expect(formatClassicalTierLabel('Trung Hòa')).toBe('Trung Hòa');
    expect(formatClassicalTierLabel('Cần Lưu Tâm')).toBe('Cần Lưu Tâm');
    expect(formatClassicalTierLabel('Báo Động')).toBe('Có Thử Thách');

    // Graceful fallback derivation (legacy mock omitting classicalProfile)
    const fallbackProfile = deriveClassicalPalaceProfile(makeSyntheticPalaceScore());
    expect(fallbackProfile.tierLabelVi).toBe('Thuận Lợi');
    expect(fallbackProfile.strengthVi).toBe('Vững');
    expect(fallbackProfile.pressureVi).toBe('Có cản trở');
    expect(fallbackProfile.strengthStarsVi).toEqual([
      'Thiên Tướng (Đắc)',
      'Lộc Tồn',
      'Văn Khúc',
      'Hồng Loan',
    ]);
    expect(fallbackProfile.pressureStarsVi).toEqual(['Triệt', 'Đẩu Quân']);
    expect(fallbackProfile.annualPulseVi).toBe('Thuận nhịp');
    expect(fallbackProfile.stageNoteVi).toContain('Triệt án ngữ');
    expect(fallbackProfile.stageNoteVi).toContain('30');

    // Clear bright palace without sát tinh or Tuần/Triệt
    const clearProfile = deriveClassicalPalaceProfile(
      makeSyntheticPalaceScore({
        score: 86,
        tierVi: 'Đại Cát',
        effectiveMajorStars: ['Vũ Khúc (Miếu)'],
        catStars: ['Lộc Tồn', 'Tả Phụ'],
        satStars: [],
        tuanTrietFlags: [],
        externalPressures: [],
        annualDelta: 6,
      }),
    );
    expect(clearProfile.strengthVi).toBe('Rất vững');
    expect(clearProfile.pressureVi).toBe('Thông thoáng');
    expect(clearProfile.pressureStarsVi).toEqual([]);
    expect(clearProfile.annualPulseVi).toBe('Vượng khí');
    expect(clearProfile.stageNoteVi).toBeNull();

    // Heavy pressure + Báo Động mapped calmly to Có Thử Thách
    const challengingProfile = deriveClassicalPalaceProfile(
      makeSyntheticPalaceScore({
        score: 41,
        tierVi: 'Báo Động',
        effectiveMajorStars: ['Cự Môn (Hãm)'],
        catStars: [],
        satStars: ['Kình Dương', 'Hóa Kỵ'],
        tuanTrietFlags: ['Tuần'],
        annualDelta: -6,
      }),
    );
    expect(challengingProfile.tierLabelVi).toBe('Có Thử Thách');
    expect(challengingProfile.strengthVi).toBe('Mỏng');
    expect(challengingProfile.pressureVi).toBe('Áp lực cao');
    expect(challengingProfile.annualPulseVi).toBe('Áp lực cao');

    // Explicit classicalProfile from backend takes full precedence
    const explicitProfile = deriveClassicalPalaceProfile(
      makeSyntheticPalaceScore({
        classicalProfile: {
          tierLabelVi: 'Thuận Lợi',
          strengthVi: 'Rất vững',
          pressureVi: 'Nhẹ',
          strengthStarsVi: ['Tử Vi (Miếu)', 'Thiên Phủ (Miếu)'],
          pressureStarsVi: ['Triệt'],
          annualPulseVi: 'Vượng khí',
          stageNoteVi: 'Ghi chú chu kỳ riêng từ bộ máy cổ điển.',
        },
      }),
    );
    expect(explicitProfile.strengthVi).toBe('Rất vững');
    expect(explicitProfile.pressureVi).toBe('Nhẹ');
    expect(explicitProfile.strengthStarsVi).toEqual(['Tử Vi (Miếu)', 'Thiên Phủ (Miếu)']);
    expect(explicitProfile.pressureStarsVi).toEqual(['Triệt']);
    expect(explicitProfile.annualPulseVi).toBe('Vượng khí');
    expect(explicitProfile.stageNoteVi).toBe('Ghi chú chu kỳ riêng từ bộ máy cổ điển.');
  });

  it('2. PalaceCell keeps ultra-clean colored tier bar without cell clutter and exposes classical 2-axis aria-label with ZERO /100', () => {
    const bundle = createMockBundle('saigon-1968');
    const palace = bundle.activeSheet.palacesByBranch[5]!;
    const scoreObj = makeSyntheticPalaceScore({
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
    });

    const { container } = render(
      <div className="laso-grid">
        <PalaceCell
          palace={palace}
          sheet={bundle.activeSheet}
          activeBranch={null}
          tamPhuongBranches={new Set()}
          scoreObj={scoreObj}
          isPhiTinh={false}
          showDualDiff={false}
          showDvMenhOverlay={false}
          showDvSihuaOverlay={false}
          showLnSihuaOverlay={false}
          showBorrowedVcdStars={true}
          effectiveDaiHanBranch={null}
          eastAsianAge={30}
          luuNienBranch={6}
          effectiveTargetYear={2026}
          dvSihuaTags={[]}
          lnSihuaTags={[]}
          sameTuanTriet={false}
          tuanBridgeAnchor={getCellBridgeAnchor(0)}
          trietBridgeAnchor={getCellBridgeAnchor(2)}
          seamAnchors={[]}
          onSelectPalace={vi.fn()}
          onPreviewBranch={vi.fn()}
        />
      </div>,
    );

    const cell = container.querySelector<HTMLElement>('.laso-palace[role="button"]')!;
    expect(cell).toBeTruthy();

    // Thin colored tier bar kept intact
    const tierBar = cell.querySelector<HTMLElement>('.laso-palace-tier-bar')!;
    expect(tierBar).toBeTruthy();
    expect(tierBar.getAttribute('aria-hidden')).toBe('true');

    // Classical aria-label with ZERO /100
    const ariaLabel = cell.getAttribute('aria-label') ?? '';
    expect(ariaLabel).toContain('Bậc Thuận Lợi · Nội lực Vững · Áp lực Có cản trở');
    expect(ariaLabel).not.toMatch(/\/100/);
    expect(ariaLabel).not.toContain('Điểm');

    // Zero extra 2-axis text clutter inside the 4×4 cell body
    expect(cell.textContent).not.toMatch(/\/100/);
    expect(cell.textContent).not.toContain('Nội lực');
    expect(cell.textContent).not.toContain('Áp lực');
  });

  it('3. MobilePalaceDeck renders crisp Bậc tổng quan badge + 2-axis pill + separated Nhịp năm tag with whitespace-nowrap, wrap-safe 360px layout, and ZERO /100', () => {
    const bundle = createMockBundle('saigon-1968');
    const menhBranch = bundle.activeSheet.menhBranch;
    const quanLocBranch = bundle.activeSheet.palacesByBranch.find(
      (p) => p.palaceName === 'Quan Lộc',
    )!.branchIndex;

    const palaceScores: WebExpertPalaceScore[] = bundle.activeSheet.palacesByBranch.map((p) => {
      if (p.branchIndex === menhBranch) {
        return makeSyntheticPalaceScore({
          branchIndex: p.branchIndex,
          branchVi: p.branchVi,
          palaceName: p.palaceName,
          tierVi: 'Thuận Lợi',
          annualYear: 2026,
          annualDelta: 3,
        });
      }
      if (p.branchIndex === quanLocBranch) {
        return makeSyntheticPalaceScore({
          branchIndex: p.branchIndex,
          branchVi: p.branchVi,
          palaceName: p.palaceName,
          score: 40,
          tierVi: 'Báo Động',
          effectiveMajorStars: ['Phá Quân (Hãm)'],
          catStars: [],
          satStars: ['Kình Dương', 'Địa Kiếp'],
          tuanTrietFlags: [],
          annualYear: 2026,
          annualDelta: -6,
        });
      }
      return makeSyntheticPalaceScore({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        score: 84,
        tierVi: 'Đại Cát',
        effectiveMajorStars: ['Thái Dương (Miếu)'],
        catStars: ['Thiên Khôi'],
        satStars: [],
        tuanTrietFlags: [],
        annualYear: 2026,
        annualDelta: 6,
      });
    });

    render(
      <MobilePalaceDeck
        sheet={bundle.activeSheet}
        selectedBranch={menhBranch}
        palaceScores={palaceScores}
        onSelectBranch={vi.fn()}
        onOpenDrawer={vi.fn()}
      />,
    );

    const deck = screen.getByTestId('mobile-palace-deck');
    expect(deck.textContent).not.toMatch(/\/100/);
    expect(deck.textContent).not.toContain('Báo Động');

    // Mệnh card checks
    const tierPill = screen.getByTestId(`mobile-palace-score-pill-${menhBranch}`);
    expect(tierPill.textContent).toBe('Thuận Lợi');
    expect(tierPill.style.whiteSpace).toBe('nowrap');

    const strip = screen.getByTestId(`mobile-palace-classical-strip-${menhBranch}`);
    expect(strip.style.flexWrap).toBe('wrap');
    expect(strip.style.maxWidth).toBe('100%');

    const axisPill = screen.getByTestId(`mobile-palace-2axis-pill-${menhBranch}`);
    expect(axisPill.textContent).toBe('Nội lực Vững · Có cản trở');
    expect(axisPill.style.whiteSpace).toBe('nowrap');
    expect(axisPill.style.maxWidth).toBe('100%');

    const annualPill = screen.getByTestId(`mobile-palace-annual-pill-${menhBranch}`);
    expect(annualPill.textContent).toBe('Nhịp năm 2026: Thuận nhịp');
    expect(annualPill.style.whiteSpace).toBe('nowrap');
    expect(annualPill.style.maxWidth).toBe('100%');

    // Quan Lộc card checks: calm mapping of 'Báo Động' -> 'Có Thử Thách' + 'Áp lực cao' annual pulse
    expect(screen.getByTestId(`mobile-palace-score-pill-${quanLocBranch}`).textContent).toBe(
      'Có Thử Thách',
    );
    expect(screen.getByTestId(`mobile-palace-2axis-pill-${quanLocBranch}`).textContent).toBe(
      'Nội lực Mỏng · Áp lực cao',
    );
    expect(screen.getByTestId(`mobile-palace-annual-pill-${quanLocBranch}`).textContent).toBe(
      'Nhịp năm 2026: Áp lực cao',
    );
  });

  it('4. DualLayerPalaceSheet renders 3-Row Classical 2-Axis Assessment Card with star traceability, separated Nhịp năm & stageNoteVi, zero /100, and zero duplication when Layer 2 expands', () => {
    stubViewport(true);
    const bundle = createMockBundle('saigon-1968');
    const phuThePalace = bundle.activeSheet.palacesByBranch.find(
      (p) => p.palaceName === 'Phu Thê',
    )!;
    const palaceScore = makeSyntheticPalaceScore({
      branchIndex: phuThePalace.branchIndex,
      branchVi: phuThePalace.branchVi,
      palaceName: phuThePalace.palaceName,
    });

    render(
      <DualLayerPalaceSheet
        palace={phuThePalace}
        sheet={bundle.activeSheet}
        palaceScore={palaceScore}
        onClose={vi.fn()}
      />,
    );

    const card = screen.getByTestId('palace-classical-2axis-card');
    expect(card.textContent).not.toMatch(/\/100/);

    // Row 1 — Bậc tổng quan
    expect(card.textContent).toContain('Bậc tổng quan');
    expect(within(card).getByTestId('palace-tier-badge').textContent).toContain('Thuận Lợi');

    // Row 2 — 2 Trục Nền Bẩm Sinh (star-traceable, 0 .vm-badge inside breakdown)
    const breakdown = within(card).getByTestId('palace-score-breakdown');
    expect(breakdown.querySelectorAll('.vm-badge')).toHaveLength(0);
    expect(within(card).getByTestId('palace-axis-strength').textContent).toContain(
      'Nội lực (Vững): Thiên Tướng (Đắc), Lộc Tồn, Văn Khúc, Hồng Loan',
    );
    expect(within(card).getByTestId('palace-axis-pressure').textContent).toContain(
      'Áp lực (Có cản trở): Triệt, Đẩu Quân',
    );

    // Row 3 — Separated Nhịp năm + triggers + italic stageNoteVi
    const annualSection = within(card).getByTestId('palace-annual-section');
    expect(annualSection.textContent).toContain('Nhịp năm 2026');
    expect(within(card).getByTestId('palace-annual-badge').textContent).toBe('Thuận nhịp');
    const triggers = within(card).getByTestId('palace-annual-triggers');
    expect(triggers.textContent).toContain('Lưu Lộc Tồn');
    expect(triggers.textContent).toContain('LN Hóa Lộc');
    expect(within(card).getByTestId('palace-stage-note').textContent).toContain('Triệt án ngữ');

    // Expanding Layer 2 (Cơ sở học thuật) keeps strictly 1 classical card (no duplicate testid) & zero /100
    fireEvent.click(screen.getByTestId('palace-scholarly-toggle'));
    expect(screen.getAllByTestId('palace-classical-2axis-card')).toHaveLength(1);
    expect(screen.getByTestId('palace-dual-sheet').textContent).not.toMatch(/\/100/);
  });

  it('5. PalaceDetailContent displays empty-pressure calm fallback text and respects explicit classicalProfile with zero /100', () => {
    const bundle = createMockBundle('saigon-1968');
    const taiBach = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch')!;
    const cleanScore = makeSyntheticPalaceScore({
      branchIndex: taiBach.branchIndex,
      branchVi: taiBach.branchVi,
      palaceName: taiBach.palaceName,
      score: 85,
      tierVi: 'Đại Cát',
      effectiveMajorStars: ['Thiên Phủ (Miếu)'],
      catStars: ['Lộc Tồn', 'Tả Phụ'],
      satStars: [],
      tuanTrietFlags: [],
      externalPressures: [],
      annualYear: 2026,
      annualDelta: 6,
      annualBreakdown: {
        lnSihua: 3,
        dhSihua: 2,
        luuDongTinh: 1,
        hanPalaceHit: 0,
        labelVi: 'Nhịp năm 2026: Vượng khí',
        triggersVi: ['LN Hóa Lộc', 'Lưu Lộc Tồn'],
      },
    });

    const { container } = render(
      <PalaceDetailContent
        palace={taiBach}
        sheet={bundle.activeSheet}
        palaceScore={cleanScore}
        readingMode="expert"
      />,
    );

    const card = screen.getByTestId('palace-classical-2axis-card');
    expect(within(card).getByTestId('palace-tier-badge').textContent).toContain('Đại Cát');
    expect(within(card).getByTestId('palace-axis-strength').textContent).toContain(
      'Nội lực (Rất vững): Thiên Phủ (Miếu), Lộc Tồn, Tả Phụ',
    );
    expect(within(card).getByTestId('palace-axis-pressure').textContent).toContain(
      'Áp lực (Thông thoáng): Không có sát tinh cản trở trực tiếp',
    );
    expect(within(card).getByTestId('palace-annual-badge').textContent).toBe('Vượng khí');
    expect(within(card).queryByTestId('palace-stage-note')).toBeNull();
    expect(container.textContent).not.toMatch(/\/100/);
  });
});
