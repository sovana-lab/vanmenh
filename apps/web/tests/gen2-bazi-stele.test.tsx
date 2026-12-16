import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DayMasterStrengthGaugeSvg,
  FiveElementsPentagonSvg,
} from '../src/components/BaziVisualizations';
import { BaziFourPillarsSection } from '../src/components/bazi-liuyao/BaziFourPillarsSection';
import { createMockBundle } from './fixtures/mockBundle';

afterEach(() => {
  cleanup();
});

function renderWithMotion(ui: React.ReactElement) {
  return render(
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="always">{ui}</MotionConfig>
    </LazyMotion>,
  );
}

function parseViewBoxWidth(svg: SVGSVGElement): number {
  const vb = svg.getAttribute('viewBox');
  if (!vb) throw new Error('SVG missing viewBox');
  const parts = vb.trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || !Number.isFinite(parts[2])) {
    throw new Error(`Invalid viewBox: ${vb}`);
  }
  return parts[2]!;
}

describe('Gen-2 Bát Tự Vertical Stele ("Bia Đá Tứ Trụ") & Dark-Mode Semantic SVGs', () => {
  const bundle = createMockBundle('saigon-1968');
  const appCss = readFileSync(resolve(__dirname, '../src/styles/app.css'), 'utf8');

  it('renders all 4 pillars as vertical columnar steles with 5 ordered strata and 24px Hanzi', () => {
    const { container } = renderWithMotion(
      <BaziFourPillarsSection
        bazi={bundle.bazi}
        isInvariantOnly={false}
        showScholarlyXRay={true}
        effectiveScoreBps={bundle.bazi.dayMasterScoreBps}
        scorePct="54.2"
        strengthRatio={0.542}
        isBorderlineStrength={false}
        shouldReduceMotion={true}
      />,
    );

    const grid = container.querySelector('.vm-bazi-pillars-grid.bazi-stele-grid');
    expect(grid).not.toBeNull();

    const cards = Array.from(container.querySelectorAll('.bazi-stele-card'));
    expect(cards).toHaveLength(4);

    const expectedHeaders = ['NĂM', 'THÁNG', 'NGÀY (NHẬT CHỦ)', 'GIỜ'];
    const expectedStemHanzi = ['戊', '丁', '丙', '戊'];
    const expectedBranchHanzi = ['申', '巳', '辰', '子'];

    cards.forEach((card, idx) => {
      const strata = Array.from(card.querySelectorAll(':scope > [data-stele-stratum]')).map((el) =>
        el.getAttribute('data-stele-stratum'),
      );
      expect(strata).toEqual(['header', 'upper-stem', 'divider', 'lower-branch', 'plinth']);

      const header = card.querySelector('[data-stele-stratum="header"]')!;
      expect(header.classList.contains('bazi-stele-head')).toBe(true);
      expect(header.textContent).toContain(expectedHeaders[idx]!);
      expect(header.textContent).toContain(bundle.bazi.pillars[idx]!.tenGodStemVi);

      const upper = card.querySelector('[data-stele-stratum="upper-stem"]')!;
      const stemHanzi = upper.querySelector('[data-stele-hanzi="stem"]') as HTMLElement;
      expect(stemHanzi).not.toBeNull();
      expect(stemHanzi.classList.contains('bazi-stele-hanzi')).toBe(true);
      expect(stemHanzi.textContent).toBe(expectedStemHanzi[idx]);
      expect(stemHanzi.style.fontSize).toBe('24px');
      expect(upper.textContent).toContain(bundle.bazi.pillars[idx]!.stemVi);
      expect(upper.textContent).toContain(bundle.bazi.pillars[idx]!.stemElement);

      const divider = card.querySelector('[data-stele-stratum="divider"]')!;
      expect(divider.classList.contains('bazi-stele-divider')).toBe(true);

      const lower = card.querySelector('[data-stele-stratum="lower-branch"]')!;
      const branchHanzi = lower.querySelector('[data-stele-hanzi="branch"]') as HTMLElement;
      expect(branchHanzi).not.toBeNull();
      expect(branchHanzi.classList.contains('bazi-stele-hanzi')).toBe(true);
      expect(branchHanzi.textContent).toBe(expectedBranchHanzi[idx]);
      expect(branchHanzi.style.fontSize).toBe('24px');
      expect(lower.textContent).toContain(bundle.bazi.pillars[idx]!.branchVi);
      expect(lower.textContent).toContain(bundle.bazi.pillars[idx]!.branchElement);

      const plinth = card.querySelector('[data-stele-stratum="plinth"]')!;
      expect(plinth.classList.contains('bazi-stele-plinth')).toBe(true);
      expect(plinth.textContent).toContain('Tàng Can');
      expect(plinth.textContent).toContain(bundle.bazi.pillars[idx]!.hiddenStems[0]!.stemVi);
      expect(plinth.textContent).toContain(bundle.bazi.pillars[idx]!.napAmVi);
      expect(plinth.textContent).toContain(bundle.bazi.pillars[idx]!.trangSinhVi!);
      expect(plinth.textContent).toContain(`Không vong: ${bundle.bazi.pillars[idx]!.tuanKhongVi}`);
    });
  });

  it('frames Trụ Ngày (Nhật Chủ) with dignified double hairline + 2px top accent and no flooded background', () => {
    renderWithMotion(
      <BaziFourPillarsSection
        bazi={bundle.bazi}
        isInvariantOnly={false}
        showScholarlyXRay={false}
        effectiveScoreBps={bundle.bazi.dayMasterScoreBps}
        scorePct="54.2"
        strengthRatio={0.542}
        isBorderlineStrength={false}
        shouldReduceMotion={true}
      />,
    );

    const dayMasterCard = screen.getByTestId('bazi-day-master-pillar');
    expect(dayMasterCard.classList.contains('bazi-stele-card')).toBe(true);
    expect(dayMasterCard.classList.contains('bazi-stele-day-master')).toBe(true);
    expect(dayMasterCard.classList.contains('overflow-hidden')).toBe(true);
    expect(dayMasterCard.classList.contains('border-t-2')).toBe(false);
    expect(dayMasterCard.style.borderTop).toBe('');
    expect(dayMasterCard.textContent).toContain('NGÀY (NHẬT CHỦ)');
    // Never flood the entire Day Master card background with --astral-gold-soft
    expect(dayMasterCard.style.background).not.toContain('astral-gold-soft');

    const topCap = screen.getByTestId('bazi-day-master-top-cap');
    expect(topCap.getAttribute('aria-hidden')).toBe('true');
    expect(topCap.classList.contains('bazi-stele-day-master-cap')).toBe(true);
    expect(topCap.classList.contains('h-[2px]')).toBe(true);

    // Verify canonical CSS contract in app.css for double hairline + razor-sharp 2px inner top cap + dashed divider
    expect(appCss).toMatch(/\.bazi-stele-day-master[\s\S]*?background:\s*var\(--bg-surface\)/);
    expect(appCss).toMatch(/\.bazi-stele-day-master[\s\S]*?border:\s*1px solid var\(--hairline-gold\)/);
    expect(appCss).toMatch(/\.bazi-stele-day-master[\s\S]*?inset 0 0 0 3px/);
    expect(appCss).toMatch(/\.bazi-stele-day-master[\s\S]*?overflow:\s*hidden/);
    expect(appCss).toMatch(/\.bazi-stele-day-master[\s\S]*?border-top-left-radius:\s*2px/);
    expect(appCss).toMatch(/\.bazi-stele-day-master[\s\S]*?border-top-right-radius:\s*2px/);
    expect(appCss).toMatch(/\.bazi-stele-day-master-cap[\s\S]*?height:\s*2px/);
    expect(appCss).not.toMatch(/\.bazi-stele-day-master::before/);
    expect(appCss).toMatch(/\.bazi-stele-divider[\s\S]*?border-top:\s*1px dashed var\(--hairline-rule\)/);
  });

  it('preserves 5-strata vertical stele silhouette for masked hour pillar when isInvariantOnly is true', () => {
    renderWithMotion(
      <BaziFourPillarsSection
        bazi={bundle.bazi}
        isInvariantOnly={true}
        showScholarlyXRay={false}
        effectiveScoreBps={bundle.bazi.dayMasterScoreBps}
        scorePct="54.2"
        strengthRatio={0.542}
        isBorderlineStrength={false}
        shouldReduceMotion={true}
      />,
    );

    const maskedHour = screen.getByTestId('bazi-masked-hour-pillar');
    expect(maskedHour.classList.contains('bazi-stele-card')).toBe(true);
    const strata = Array.from(maskedHour.querySelectorAll(':scope > [data-stele-stratum]')).map((el) =>
      el.getAttribute('data-stele-stratum'),
    );
    expect(strata).toEqual(['header', 'upper-stem', 'divider', 'lower-branch', 'plinth']);
    expect(maskedHour.textContent).toContain('GIỜ');
    expect(maskedHour.textContent).toContain('Chưa rõ giờ');
    expect(maskedHour.textContent).not.toContain('Tích Lịch Hỏa');
  });

  it('uses only semantic theme CSS tokens in DayMasterStrengthGaugeSvg & FiveElementsPentagonSvg (zero hardcoded rgba/hex)', () => {
    const { container } = render(
      <div>
        <DayMasterStrengthGaugeSvg
          scoreBps={5420}
          strengthClass="THAN_VUONG"
          strengthLabelVi="Thân Vượng"
          dayMasterStemVi="Bính"
          dayMasterElement="Hỏa"
        />
        <FiveElementsPentagonSvg bazi={bundle.bazi} isInvariantOnly={false} />
      </div>,
    );

    const svgs = Array.from(container.querySelectorAll('svg'));
    expect(svgs).toHaveLength(2);

    for (const svg of svgs) {
      const markup = svg.outerHTML;
      expect(markup).not.toMatch(/rgba?\s*\(/i);
      expect(markup).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }

    const gauge = screen.getByTestId('bazi-strength-gauge');
    expect(gauge.querySelector('[data-gauge-zone="weak"]')?.getAttribute('stroke')).toBe(
      'var(--astral-gold-soft)',
    );
    expect(gauge.querySelector('[data-gauge-zone="balanced"]')?.getAttribute('stroke')).toBe(
      'var(--jade-soft)',
    );
    expect(gauge.querySelector('[data-gauge-zone="strong"]')?.getAttribute('stroke')).toBe(
      'var(--vermilion-soft)',
    );
  });

  it('ensures ALL SVG labels in FiveElementsPentagonSvg and DayMasterStrengthGaugeSvg stay >= 12px effective size on mobile & desktop', () => {
    render(
      <div>
        <DayMasterStrengthGaugeSvg
          scoreBps={4100}
          strengthClass="THAN_NHUOC"
          strengthLabelVi="Thân Nhược"
          dayMasterStemVi="Bính"
          dayMasterElement="Hỏa"
        />
        <FiveElementsPentagonSvg bazi={bundle.bazi} isInvariantOnly={false} />
      </div>,
    );

    const pentagonSvg = screen.getByTestId('bazi-five-elements-pentagon').querySelector('svg')!;
    const pentagonVbW = parseViewBoxWidth(pentagonSvg);
    const pentagonTexts = Array.from(pentagonSvg.querySelectorAll('text'));
    expect(pentagonTexts.length).toBeGreaterThanOrEqual(20);

    // Worst-case 360px mobile inner SVG width (~288px) and desktop (~340px)
    for (const renderedWidth of [288, 340]) {
      for (const textEl of pentagonTexts) {
        const fontSize = Number(textEl.getAttribute('font-size'));
        expect(Number.isFinite(fontSize)).toBe(true);
        const effectivePx = fontSize * (renderedWidth / pentagonVbW);
        expect(effectivePx).toBeGreaterThanOrEqual(12);
      }
    }

    const gaugeSvg = screen.getByTestId('bazi-strength-gauge').querySelector('svg')!;
    const gaugeVbW = parseViewBoxWidth(gaugeSvg);
    const gaugeTexts = Array.from(gaugeSvg.querySelectorAll('text'));
    expect(gaugeTexts.length).toBe(5);

    // Gauge maxWidth is 260px; check 240px (tight mobile) and 260px (desktop)
    for (const renderedWidth of [240, 260]) {
      for (const textEl of gaugeTexts) {
        const fontSize = Number(textEl.getAttribute('font-size'));
        expect(Number.isFinite(fontSize)).toBe(true);
        const effectivePx = fontSize * (renderedWidth / gaugeVbW);
        expect(effectivePx).toBeGreaterThanOrEqual(12);
      }
    }
  });
});
