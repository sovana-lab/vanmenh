/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { relationshipSourceComparison } from '../src/components/plain-reading/relationshipSourceComparison';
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
describe('relationship comparison from synthetic WASM charts', () => {
  it('renders distinct Phu The readings and day/month facts without a relationship conclusion', () => {
    const cases = [
      { bundle: chart(1995,1,15,2), section:'14.25', reading:'xích mích', facts:['chi ngày Ngọ', 'trụ tháng Đinh Sửu', 'chi năm Tuất và chi ngày Ngọ', 'chi tháng Sửu và chi ngày Ngọ'] },
      { bundle: chart(1995,6,15,2), section:'14.3', reading:'chậm kết hôn', facts:['chi ngày Sửu', 'trụ tháng Nhâm Ngọ', 'chi tháng Ngọ và chi ngày Sửu'] },
    ];
    for (const {bundle,section,reading,facts} of cases) {
      const comparison = relationshipSourceComparison(bundle.bazi, true, true)!;
      show(bundle);
      const card = screen.getByTestId('plain-life-card-tinh-cam');
      expect(within(card).getByTestId(`career-relationship-source-${section}`).textContent).toContain(reading);
      const paragraph = within(card).getByTestId('relationship-source-comparison').textContent!;
      expect(paragraph).toBe(comparison);
      for (const fact of facts) expect(paragraph).toContain(fact);
      expect(paragraph).toContain('chưa đủ để luận riêng về quan hệ');
      console.log('RELATIONSHIP', section, paragraph);
      cleanup();
      const missing = structuredClone(bundle); missing.effectiveShichenBranch = null;
      show(missing);
      expect(screen.queryByTestId('relationship-source-comparison')).toBeNull();
      cleanup();
    }
    const altered = structuredClone(cases[0]!.bundle);
    altered.bazi.interactions = undefined;
    const noCatalog = relationshipSourceComparison(altered.bazi, true, true)!;
    expect(noCatalog).not.toMatch(/không có.*tương tác/);
    expect(noCatalog).toContain('chưa đủ để luận riêng');
    expect(relationshipSourceComparison(altered.bazi, false, true)).toBeUndefined();
    expect(relationshipSourceComparison(altered.bazi, true, false)).toBeUndefined();
  });
});