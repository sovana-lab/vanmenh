import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BaziFourPillarsSection } from '../src/components/bazi-liuyao/BaziFourPillarsSection';
import {
  CenterThienBan,
  formatMobileThienBanEyebrow,
} from '../src/components/palace-editorial/CenterThienBan';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

describe('Gen-3 Thiên Bàn Mobile Eyebrow & Bát Tự Stele Razor-Sharp Cap', () => {
  const bundle = createMockBundle('saigon-1968');
  const appCss = readFileSync(resolve(__dirname, '../src/styles/app.css'), 'utf8');

  it('renders concise mobile eyebrow (sm:hidden) and full desktop eyebrow (hidden sm:inline) in CenterThienBan', () => {
    const namPhaiSheet = {
      ...bundle.activeSheet,
      siloLabelVi: 'Tử Vi Nam Phái (Việt Nam)',
    };

    const { container } = render(
      <CenterThienBan
        profileName="Nguyễn Thanh Thế"
        gender="male"
        sheet={namPhaiSheet}
        temporal={bundle.temporal}
        effectiveSilo="nam-phai"
        isPhiTinh={false}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={namPhaiSheet.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );

    const mobileEyebrow = screen.getByTestId('thienban-eyebrow-mobile');
    expect(mobileEyebrow.textContent?.trim()).toBe('TỬ VI NAM PHÁI · 12 CUNG');
    expect(mobileEyebrow.classList.contains('vm-section-index')).toBe(true);
    expect(mobileEyebrow.classList.contains('sm:hidden')).toBe(true);
    expect(mobileEyebrow.textContent).not.toContain('(VIỆT NAM)');

    const desktopEyebrow = screen.getByTestId('thienban-eyebrow-desktop');
    expect(desktopEyebrow.textContent?.trim()).toBe('LÁ SỐ 12 CUNG · TỬ VI NAM PHÁI (VIỆT NAM)');
    expect(desktopEyebrow.classList.contains('vm-section-index')).toBe(true);
    expect(desktopEyebrow.classList.contains('hidden')).toBe(true);
    expect(desktopEyebrow.classList.contains('sm:inline')).toBe(true);

    // First .vm-section-index remains the full desktop label for legacy selectors
    expect(container.querySelector('.vm-section-index')).toBe(desktopEyebrow);
  });

  it('adapts mobile CenterThienBan eyebrow dynamically across schools without verbose truncation', () => {
    expect(formatMobileThienBanEyebrow('nam-phai', 'TỬ VI NAM PHÁI (VIỆT NAM)')).toBe(
      'TỬ VI NAM PHÁI · 12 CUNG',
    );
    expect(formatMobileThienBanEyebrow('bac-phai-phi-tinh', 'BẮC PHÁI TỨ HÓA PHI TINH')).toBe(
      'TỬ VI BẮC PHÁI · 12 CUNG',
    );
    expect(formatMobileThienBanEyebrow('toan-thu', 'ĐẨU SỐ TOÀN THƯ')).toBe(
      'TỬ VI TOÀN THƯ · 12 CUNG',
    );
    expect(formatMobileThienBanEyebrow('nam-phai', 'TỬ VI TRUNG CHÂU')).toBe(
      'TỬ VI TRUNG CHÂU · 12 CUNG',
    );

    const bacPhaiSheet = {
      ...bundle.activeSheet,
      siloLabelVi: 'Bắc Phái Tứ Hóa Phi Tinh',
    };

    render(
      <CenterThienBan
        profileName="Nguyễn Thanh Thế"
        gender="male"
        sheet={bacPhaiSheet}
        temporal={bundle.temporal}
        effectiveSilo="bac-phai-phi-tinh"
        isPhiTinh={true}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={bacPhaiSheet.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );

    const mobileEyebrow = screen.getByTestId('thienban-eyebrow-mobile');
    expect(mobileEyebrow.textContent?.trim()).toBe('TỬ VI BẮC PHÁI · 12 CUNG');
    expect(mobileEyebrow.textContent!.trim().length).toBeLessThanOrEqual(28);
  });

  it('gives NGÀY (NHẬT CHỦ) stele razor-sharp overflow-hidden inner 2px top cap with zero curved border-top', () => {
    const { container } = renderWithMotion(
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
    expect(dayMasterCard.classList.contains('relative')).toBe(true);
    expect(dayMasterCard.classList.contains('overflow-hidden')).toBe(true);
    expect(dayMasterCard.className).not.toMatch(/\bborder-t-\d/);
    expect(dayMasterCard.style.borderTop).toBe('');
    expect(dayMasterCard.style.borderTopWidth).toBe('');

    const caps = container.querySelectorAll('[data-testid="bazi-day-master-top-cap"]');
    expect(caps).toHaveLength(1);
    const cap = caps[0] as HTMLElement;
    expect(dayMasterCard.contains(cap)).toBe(true);
    expect(cap.getAttribute('aria-hidden')).toBe('true');
    expect(cap.classList.contains('bazi-stele-day-master-cap')).toBe(true);
    expect(cap.classList.contains('pointer-events-none')).toBe(true);
    expect(cap.classList.contains('absolute')).toBe(true);
    expect(cap.classList.contains('inset-x-0')).toBe(true);
    expect(cap.classList.contains('top-0')).toBe(true);
    expect(cap.classList.contains('h-[2px]')).toBe(true);

    // CSS contract: razor-sharp top corners, overflow hidden, single cap rule (no ::before double-cap)
    const dayMasterRule = appCss.match(
      /\.bazi-stele-day-master\s*\{[^}]*\}/,
    )?.[0];
    expect(dayMasterRule).toBeTruthy();
    expect(dayMasterRule).toContain('overflow: hidden');
    expect(dayMasterRule).toContain('border-top-left-radius: 2px');
    expect(dayMasterRule).toContain('border-top-right-radius: 2px');
    expect(dayMasterRule).not.toMatch(/border-top:\s*2px/);
    expect(appCss).not.toMatch(/\.bazi-stele-day-master::before/);
    expect(appCss).toMatch(/\.bazi-stele-day-master-cap\s*\{[^}]*height:\s*2px/);
  });
});
