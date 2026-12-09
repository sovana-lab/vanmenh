import { cleanup, render } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ALL_TUAN_TRIET_VARIANTS = [
  'Tuần',
  'Tuần Trung',
  'Tuần Không',
  'Triệt',
  'Triệt Lộ',
  'Triệt Không',
] as const;

const TUAN_TRIET_TEXT_RE = /\b(tuần(?:\s+(?:trung|không))?|triệt(?:\s+(?:lộ|không))?)\b/i;

function makeVcdTuanTrietBundle(sameSeam: boolean) {
  const bundle = createMockBundle('saigon-1968');
  // Host branch 5 (Tỵ) is the seam host for pair (4, 5); branch 8 (Thân) is the seam host for pair (8, 9).
  const vcdBranch = 5;
  const tuanBranches: [number, number] = [4, 5];
  const trietBranches: [number, number] = sameSeam ? [4, 5] : [8, 9];

  const variantMinorStars = ALL_TUAN_TRIET_VARIANTS.map((name) => ({
    name,
    isMajor: false,
    elementVi: 'Hỏa' as const,
    brightness: null,
    sihuaTransform: null,
  }));

  const patchedSheet = {
    ...bundle.activeSheet,
    tuanBranches,
    trietBranches,
    palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) => {
      if (p.branchIndex === vcdBranch) {
        return {
          ...p,
          palaceName: 'Thiên Di',
          majorStars: [],
          voChinhDieu: true,
          tuanTrung: true,
          trietLo: true,
          tamKhongTypes: [...ALL_TUAN_TRIET_VARIANTS, 'Thiên Không'],
          minorStars: [
            ...p.minorStars.filter((s) => s.name !== 'Thiên Không'),
            ...variantMinorStars,
          ],
        };
      }
      return {
        ...p,
        tuanTrung: tuanBranches.includes(p.branchIndex),
        trietLo: trietBranches.includes(p.branchIndex),
        tamKhongTypes: [],
      };
    }),
  };

  return {
    ...bundle,
    activeSheet: patchedSheet,
    vcdBranch,
  };
}

describe('Tuần / Triệt deduplication across Sheet, Mobile Deck, and Print Dossier', () => {
  afterEach(() => {
    cleanup();
  });

  it('PalaceEditorialSheet renders TUẦN/TRIỆT only on the seam bridge and 0 times inside the VCD palace body', () => {
    const { activeSheet, temporal } = makeVcdTuanTrietBundle(true);

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="VCD Tuần Triệt Dedup"
            gender="male"
            sheet={activeSheet}
            temporal={temporal}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const grid = container.querySelector('[data-testid="astrolabe-grid"]')!;
    const palaceCells = Array.from(grid.querySelectorAll('.laso-palace'));
    const thienDiCell = palaceCells.find((cell) =>
      cell.querySelector('.laso-palace-name')?.textContent?.includes('Thiên Di'),
    );
    expect(thienDiCell).toBeTruthy();

    // Seam bridge renders TUẦN · TRIỆT outside .laso-palace-content
    const seamBridge = thienDiCell!.querySelector('.laso-seam-bridge');
    expect(seamBridge?.textContent?.trim()).toBe('TUẦN · TRIỆT');

    // Palace body (.laso-palace-content) must have 0 occurrences of any Tuần/Triệt variant
    const palaceBody = thienDiCell!.querySelector('.laso-palace-content')!;
    expect(palaceBody.textContent ?? '').not.toMatch(TUAN_TRIET_TEXT_RE);

    // Residual non-Tuần/Triệt Tam Không badge (Thiên Không) is preserved
    const tamKhongBadges = Array.from(
      palaceBody.querySelectorAll('.laso-tamkhong-row .vm-badge'),
    ).map((el) => (el.textContent ?? '').trim());
    expect(tamKhongBadges).toEqual(['Thiên Không']);
  });

  it('PalaceEditorialSheet also deduplicates when TUẦN and TRIỆT occupy separate seams', () => {
    const { activeSheet, temporal } = makeVcdTuanTrietBundle(false);

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="VCD Separate Seams"
            gender="male"
            sheet={activeSheet}
            temporal={temporal}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const grid = container.querySelector('[data-testid="astrolabe-grid"]')!;
    const seamTexts = Array.from(grid.querySelectorAll('.laso-seam-bridge')).map((el) =>
      (el.textContent ?? '').trim(),
    );
    expect(seamTexts).toContain('TUẦN');
    expect(seamTexts).toContain('TRIỆT');

    const palaceCells = Array.from(grid.querySelectorAll('.laso-palace'));
    const thienDiCell = palaceCells.find((cell) =>
      cell.querySelector('.laso-palace-name')?.textContent?.includes('Thiên Di'),
    )!;
    const palaceBody = thienDiCell.querySelector('.laso-palace-content')!;
    expect(palaceBody.textContent ?? '').not.toMatch(TUAN_TRIET_TEXT_RE);
  });

  it('MobilePalaceDeck strips all Tuần/Triệt variants from minor-star columns so they appear only once in card header', () => {
    const { activeSheet, vcdBranch } = makeVcdTuanTrietBundle(true);

    const { container } = render(
      <MobilePalaceDeck
        sheet={activeSheet}
        selectedBranch={vcdBranch}
        onSelectBranch={vi.fn()}
      />,
    );

    const cards = Array.from(container.querySelectorAll('.vm-mobile-palace-card'));
    const thienDiCard = cards.find((card) => card.textContent?.includes('Cung Thiên Di'));
    expect(thienDiCard).toBeTruthy();

    const minorCols = thienDiCard!.querySelector('.vm-mobile-palace-cols')!;
    expect(minorCols.textContent ?? '').not.toMatch(TUAN_TRIET_TEXT_RE);
  });

  it('PrintFullDossier renders TUẦN · TRIỆT only on the print seam bridge and 0 times inside .vm-print-palace-body', () => {
    const bundle = makeVcdTuanTrietBundle(true);
    const profile = DEMO_PRESETS[0]!.profile;

    const { container } = render(<PrintFullDossier profile={profile} bundle={bundle} />);

    const printGrid = container.querySelector('.vm-print-chart-grid')!;
    const palaceCells = Array.from(printGrid.querySelectorAll('.laso-palace'));
    const thienDiCell = palaceCells.find((cell) =>
      cell.querySelector('.laso-palace-name')?.textContent?.includes('Thiên Di'),
    );
    expect(thienDiCell).toBeTruthy();

    expect(thienDiCell!.querySelector('.vm-print-bridge')?.textContent?.trim()).toBe('TUẦN · TRIỆT');
    const printBody = thienDiCell!.querySelector('.vm-print-palace-body')!;
    expect(printBody.textContent ?? '').not.toMatch(TUAN_TRIET_TEXT_RE);
  });
});
