/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { careerMonthFacts, careerSourceComparison } from '../src/components/plain-reading/careerSourceComparison';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});
function chart(year: number, month: number, day: number, hour: number): WebFullBundle {
  const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year, month, day, hour, minute:0,
    birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
    lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear:2026,
    hourCertaintyMode:'EXACT_TIME' as const, birthTimeWindow:'SANG' as const, hospitalVerifiedHour:true,
    lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
  const result = computeServerChartBundle({birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null});
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}
function show(bundle: WebFullBundle) {
  return render(createElement(PlainReadingView, { profile: { ...createBlankBirthProfile(), hasBirthDate:true, hasBirthTime:true },
    bundle, isInvariantBundle:false, feedbackChartContext:null, onOpenBoard:vi.fn(), onOpenBaziLiuyao:vi.fn(), onOpenRectification:vi.fn() }));
}
describe('career comparison from synthetic WASM charts', () => {
  it('distinguishes observed Quan–Ấn factors from a month that does not satisfy that observation', () => {
    const observed = chart(1994,6,4,4);
    const other = chart(1995,3,15,12);
    const baziObserved = careerSourceComparison(observed.bazi, true, true);
    const baziOther = careerSourceComparison(other.bazi, true, true);
    expect(baziObserved).toContain('Chính Quan (Bính)');
    expect(baziObserved).toContain('Thiên Ấn (Kỷ)');
    expect(baziObserved).toContain('chưa đủ để kết luận');
    expect(baziOther).toBeUndefined();
    const facts = careerMonthFacts(other.bazi, true, true)!;
    expect(facts).toContain('chưa đủ để luận nghề');
    console.log('CAREER_OBSERVED', baziObserved);
    console.log('CAREER_OTHER', facts);
    show(observed);
    const career = screen.getByTestId('plain-life-card-su-nghiep');
    expect(within(career).getByTestId('career-source-comparison').textContent).toBe(baziObserved);
    expect(career.textContent).toContain('khả năng đảm nhiệm nhiều mặt công việc');
    cleanup();
    show(other);
    const otherCareer = screen.getByTestId('plain-life-card-su-nghiep');
    expect(within(otherCareer).getByTestId('career-source-comparison').textContent).toBe(facts);
    expect(within(otherCareer).getByTestId('career-relationship-source-8.12').textContent).toContain('y dược');
    cleanup();
    // These are altered copies, not independently computed charts.
    const changed = structuredClone(observed);
    changed.bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Thiên Tài';
    expect(careerSourceComparison(changed.bazi, true, true)).toBeUndefined();
    expect(careerMonthFacts(changed.bazi, false, true)).toBeUndefined();
    expect(careerMonthFacts(changed.bazi, true, false)).toBeUndefined();
    const missing = structuredClone(observed); missing.effectiveShichenBranch = null;
    show(missing);
    expect(screen.queryByTestId('career-source-comparison')).toBeNull();
    cleanup();
  });
});
