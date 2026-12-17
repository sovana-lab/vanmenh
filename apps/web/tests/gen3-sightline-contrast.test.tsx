import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PalaceSightlineOverlay } from '../src/components/palace-editorial/PalaceSightlineOverlay';
import { computeSightlineData } from '../src/components/palace-editorial/palaceGeometry';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function extractBlock(css: string, anchor: string): string {
  const start = css.indexOf(anchor);
  if (start < 0) return '';
  const openBrace = css.indexOf('{', start);
  if (openBrace < 0) return '';
  let depth = 0;
  for (let i = openBrace; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(openBrace + 1, i);
    }
  }
  return '';
}

function readCssToken(block: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`${escaped}:\\s*([^;]+);`));
  return match ? match[1]!.trim() : null;
}

describe('Gen-3 Sightline Contrast Tokens, Dark-Mode Vertex Halos & CSS Polish Contracts', () => {
  const appCss = readFileSync(resolve(__dirname, '../src/styles/app.css'), 'utf8');

  afterEach(() => {
    cleanup();
  });

  it('defines light (Hoàng Giấy) and boosted dark (Sơn Mài) --sightline-* CSS custom properties', () => {
    const lightBlock = extractBlock(appCss, '[data-theme="hoang-giay"],');
    const darkBlock = extractBlock(appCss, ':root[data-theme="son-mai"],');

    expect(readCssToken(lightBlock, '--sightline-tamhop-stroke')).toBe('var(--vermilion-anchor)');
    expect(readCssToken(lightBlock, '--sightline-tamhop-opacity')).toBe('0.48');
    expect(readCssToken(lightBlock, '--sightline-tamhop-phi-opacity')).toBe('0.24');
    expect(readCssToken(lightBlock, '--sightline-tamhop-chord-opacity')).toBe('0.32');
    expect(readCssToken(lightBlock, '--sightline-xung-stroke')).toBe('var(--jade-ink)');
    expect(readCssToken(lightBlock, '--sightline-xung-opacity')).toBe('0.66');
    expect(readCssToken(lightBlock, '--sightline-nhihop-stroke')).toBe('var(--elem-thuy)');
    expect(readCssToken(lightBlock, '--sightline-nhihop-opacity')).toBe('0.52');
    expect(readCssToken(lightBlock, '--sightline-anchor-halo')).toContain('rgba(255, 250, 240, 0.72)');

    expect(readCssToken(darkBlock, '--sightline-tamhop-stroke')).toBe('#E5735E');
    expect(readCssToken(darkBlock, '--sightline-tamhop-opacity')).toBe('0.62');
    expect(readCssToken(darkBlock, '--sightline-tamhop-phi-opacity')).toBe('0.24');
    expect(readCssToken(darkBlock, '--sightline-tamhop-chord-opacity')).toBe('0.48');
    expect(readCssToken(darkBlock, '--sightline-tamhop-chord-phi-opacity')).toBe('0.20');
    expect(readCssToken(darkBlock, '--sightline-xung-stroke')).toBe('#F0A875');
    expect(readCssToken(darkBlock, '--sightline-xung-opacity')).toBe('0.78');
    expect(readCssToken(darkBlock, '--sightline-nhihop-stroke')).toBe('#6FD4A8');
    expect(readCssToken(darkBlock, '--sightline-nhihop-opacity')).toBe('0.55');
    expect(readCssToken(darkBlock, '--sightline-anchor-fill')).toBe('#F0A875');
    expect(readCssToken(darkBlock, '--sightline-anchor-halo')).toBe(
      '0 0 0 1.5px #171412, 0 0 6px rgba(240, 168, 117, 0.32)',
    );

    // Sơn Mài dark-mode opacities strictly exceed Hoàng Giấy light-mode defaults
    expect(Number(readCssToken(darkBlock, '--sightline-tamhop-opacity'))).toBeGreaterThan(
      Number(readCssToken(lightBlock, '--sightline-tamhop-opacity')),
    );
    expect(Number(readCssToken(darkBlock, '--sightline-tamhop-chord-opacity'))).toBeGreaterThan(
      Number(readCssToken(lightBlock, '--sightline-tamhop-chord-opacity')),
    );
    expect(Number(readCssToken(darkBlock, '--sightline-xung-opacity'))).toBeGreaterThan(
      Number(readCssToken(lightBlock, '--sightline-xung-opacity')),
    );
    expect(Number(readCssToken(darkBlock, '--sightline-nhihop-opacity'))).toBeGreaterThan(
      Number(readCssToken(lightBlock, '--sightline-nhihop-opacity')),
    );
  });

  it('wires sightline paths and vertex anchor dots to theme-aware CSS custom properties and dims cleanly in Phi Tinh mode', () => {
    const sightlineData = computeSightlineData(2);

    const { container, rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceSightlineOverlay
            activeBranch={2}
            isPhiTinh={false}
            shouldReduceMotion={true}
            sightlineData={sightlineData}
            phiArrowPaths={[]}
            gridSize={{ w: 400, h: 400 }}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const svg = container.querySelector('[data-testid="laso-sightlines"]')!;
    expect(svg.getAttribute('data-phi-tinh')).toBe('false');

    expect(svg.querySelector('[data-sightline="tam-hop-1"]')?.getAttribute('stroke')).toBe(
      'var(--sightline-tamhop-stroke)',
    );
    expect(svg.querySelector('[data-sightline="xung-chieu"]')?.getAttribute('stroke')).toBe(
      'var(--sightline-xung-stroke)',
    );
    expect(svg.querySelector('[data-sightline="nhi-hop"]')?.getAttribute('stroke')).toBe(
      'var(--sightline-nhihop-stroke)',
    );

    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-1"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-tamhop-opacity)');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-chord"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-tamhop-chord-opacity)');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="xung-chieu"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-xung-opacity)');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="nhi-hop"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-nhihop-opacity)');

    // Vertex anchor dots match theme-aware sightline strokes & receive anchor halo shadow
    const anchors = Array.from(container.querySelectorAll<HTMLElement>('.laso-vertex-anchor'));
    expect(anchors).toHaveLength(5);

    const anchorByKey = new Map(anchors.map((el) => [el.getAttribute('data-sightline-anchor'), el]));
    expect(anchorByKey.get('self')?.style.background).toBe(
      'var(--sightline-anchor-fill, var(--sightline-tamhop-stroke))',
    );
    expect(anchorByKey.get('th1')?.style.background).toBe(
      'var(--sightline-anchor-fill, var(--sightline-tamhop-stroke))',
    );
    expect(anchorByKey.get('th2')?.style.background).toBe(
      'var(--sightline-anchor-fill, var(--sightline-tamhop-stroke))',
    );
    expect(anchorByKey.get('xc')?.style.background).toBe(
      'var(--sightline-anchor-fill, var(--sightline-xung-stroke))',
    );
    expect(anchorByKey.get('nh')?.style.background).toBe(
      'var(--sightline-anchor-fill, var(--sightline-nhihop-stroke))',
    );

    for (const dot of anchors) {
      expect(dot.getAttribute('data-anchor-radius')).toBe('3.6');
      expect(dot.style.width).toBe('7.2px');
      expect(dot.style.height).toBe('7.2px');
      expect(dot.style.boxShadow).toBe('var(--sightline-anchor-halo)');
    }

    // Phi Tinh mode dims sightlines via dedicated phi opacity tokens (0.24 Tam Hợp / 0.20 chord)
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceSightlineOverlay
            activeBranch={2}
            isPhiTinh={true}
            shouldReduceMotion={true}
            sightlineData={sightlineData}
            phiArrowPaths={[]}
            gridSize={{ w: 400, h: 400 }}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(svg.getAttribute('data-phi-tinh')).toBe('true');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-1"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-tamhop-phi-opacity)');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-chord"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-tamhop-chord-phi-opacity)');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="xung-chieu"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-xung-phi-opacity)');
    expect(
      svg.querySelector<SVGPathElement>('[data-sightline="nhi-hop"]')?.style.strokeOpacity,
    ).toBe('var(--sightline-nhihop-phi-opacity)');
  });

  it('enforces single-row 44px mobile control strip, non-wrapping brightness tags, razor-sharp Day Master stele cap, and zero mobile backdrop-filter blur', () => {
    const mobileStripBlock = extractBlock(appCss, '.laso-mobile-control-strip {');
    expect(mobileStripBlock).toContain('min-height: 44px');
    expect(mobileStripBlock).toContain('flex-wrap: nowrap');
    expect(mobileStripBlock).not.toMatch(/backdrop-filter:\s*(?!none)/);

    const brightnessBlock = extractBlock(appCss, '.laso-star-brightness {');
    expect(brightnessBlock).toContain('white-space: nowrap');

    const dayMasterBlock = extractBlock(appCss, '.bazi-stele-card.bazi-stele-day-master,');
    expect(dayMasterBlock).toContain('overflow: hidden');
    expect(dayMasterBlock).toContain('border-top-left-radius: 2px');
    expect(dayMasterBlock).toContain('border-top-right-radius: 2px');
    expect(appCss).not.toContain('.bazi-stele-day-master::before');

    const dayMasterCapBlock = extractBlock(appCss, '.bazi-stele-day-master-cap {');
    expect(dayMasterCapBlock).toContain('height: 2px');
    expect(dayMasterCapBlock).toContain('top: 0');
  });
});
