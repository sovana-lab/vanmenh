import { render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { DaiVanTimelineScrubber } from '../src/components/DaiVanTimelineScrubber';
import { ExecutiveSummaryCard } from '../src/components/ExecutiveSummaryCard';
import { MonthlyTransitTimeline } from '../src/components/MonthlyTransitTimeline';
import { LandingPage } from '../src/components/studio/LandingPage';
import { createBlankBirthProfile, DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

function renderWithMotion(ui: React.ReactElement) {
  return render(
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="always">{ui}</MotionConfig>
    </LazyMotion>,
  );
}

describe('Round 3 Visual Overhaul — Mountain Hero Scroll & Maximum Visualizations', () => {
  it('renders clean Mountain Landscape Scroll above the shimmering motto with minimal text on LandingPage', () => {
    const profile = createBlankBirthProfile();
    renderWithMotion(
      <LandingPage
        profile={profile}
        temporal={null}
        isLunarDivergentVnCn={false}
        hasCast={false}
        onUpdateProfile={vi.fn()}
        onSelectPreset={vi.fn()}
        onResetBlank={vi.fn()}
        onProceedStep2={vi.fn()}
        onSkipToStep3={vi.fn()}
        onOpenStudio={vi.fn()}
        onOpenGieoQue={vi.fn()}
        onOpenAgents={vi.fn()}
      />,
    );

    const artCard = screen.getByTestId('hero-mountain-artwork');
    expect(artCard).toBeTruthy();
    const img = artCard.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/brand/son-thuy-hero.jpg');
    const motto = screen.getByTestId('humanistic-motto');
    expect(motto.textContent).toContain('Biết mệnh để tu tâm');
    expect(motto.textContent).toContain('Hiểu thời để giữ mình');
    // Dense 3-bullet feature ledger was removed from left column
    expect(screen.queryByText(/An 105\+9 sao theo 3 phái chuẩn mực/i)).toBeNull();
    // MCP copy button must not reference an unpublished npm version tag
    expect(screen.getByText('npx -y sovana-mcp')).toBeTruthy();
    expect(screen.queryByText(/sovana-mcp@0\.5\.0/)).toBeNull();
  });

  it('renders Five-Elements Pentagon, Strength Gauge, Day Master highlight, 100-Year Life Curve, 12-Month Wave, and 4-Axis Vitality Rings', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');

    const { unmount } = renderWithMotion(
      <BaziLiuyaoPanel
        bazi={bundle.bazi}
        liuyao={bundle.liuyao}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        mode="stacked"
      />,
    );
    expect(screen.getByTestId('bazi-day-master-pillar').textContent).toContain('TRỤ NGÀY · BẠN');
    expect(screen.getByTestId('bazi-strength-gauge')).toBeTruthy();
    expect(screen.getByTestId('bazi-five-elements-pentagon')).toBeTruthy();
    unmount();

    // INVARIANT_ONLY hides 4-pillar strength gauge and Dụng Thần badge
    const invRes = renderWithMotion(
      <BaziLiuyaoPanel
        bazi={bundle.bazi}
        liuyao={bundle.liuyao}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        isInvariantOnly
        mode="stacked"
      />,
    );
    expect(screen.queryByTestId('bazi-strength-gauge')).toBeNull();
    expect(screen.getByTestId('bazi-five-elements-pentagon').textContent).not.toContain('DỤNG THẦN');
    invRes.unmount();

    // 100-Year Life Curve + 3 Milestones
    const cycles =
      bundle.activeSheet.daiHanCycles && bundle.activeSheet.daiHanCycles.length > 0
        ? bundle.activeSheet.daiHanCycles
        : bundle.activeSheet.palacesByBranch.slice(0, 10).map((p, idx) => ({
            index: idx + 1,
            branchIndex: p.branchIndex,
            branchVi: p.branchVi,
            stemIndex: p.stemIndex,
            stemVi: p.stemVi,
            palaceName: p.palaceName,
            startAge: 5 + idx * 10,
            endAge: 14 + idx * 10,
            startYear: 1972 + idx * 10,
            endYear: 1981 + idx * 10,
            isCurrent: idx === 5,
            transforms: [],
          }));
    const dv = renderWithMotion(
      <DaiVanTimelineScrubber
        cycles={cycles}
        palacesByBranch={bundle.activeSheet.palacesByBranch}
        selectedBranch={cycles[0]?.branchIndex ?? 0}
        currentBranch={cycles.find((c) => c.isCurrent)?.branchIndex ?? 0}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        activeTransforms={[]}
        onSelectBranch={vi.fn()}
        onResetToCurrent={vi.fn()}
        onToggleDvMenh={vi.fn()}
        onToggleDvSihua={vi.fn()}
      />,
    );
    expect(screen.getByTestId('daivan-life-curve').textContent).toContain('Đường Cong Nhịp Vận 100 Năm');
    expect(screen.getByTestId('daivan-life-curve').textContent).toContain('Mốc thuận nhất');
    dv.unmount();

    // 12-Month Rhythm Wave + 4-Axis Vitality Rings
    const exec = renderWithMotion(
      <>
        <ExecutiveSummaryCard profile={profile} bundle={bundle} />
        <MonthlyTransitTimeline sheet={bundle.activeSheet} />
      </>,
    );
    expect(screen.getByTestId('exec-vitality-rings')).toBeTruthy();
    expect(screen.getByTestId('monthly-rhythm-wave')).toBeTruthy();
    exec.unmount();
  });
});
