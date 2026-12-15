/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';

import { createBlankBirthProfile } from '../src/lib/urlState';
import { annualScopeReading } from '../src/components/plain-reading/annualScopeReading';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});
function chart(year: number, month: number, day: number, hour: number, targetYear: number, unknown = false): WebFullBundle {
  const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year, month, day, hour, minute:0,
    birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
    lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear,
    hourCertaintyMode:unknown ? 'UNKNOWN' as const : 'EXACT_TIME' as const, birthTimeWindow:'SANG' as const, hospitalVerifiedHour:!unknown,
    lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
  const result = computeServerChartBundle({birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null});
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}
function show(bundle: WebFullBundle) {
  return render(createElement(PlainReadingView, { profile: { ...createBlankBirthProfile(), hasBirthDate:true, hasBirthTime:true },
    bundle, isInvariantBundle:false, feedbackChartContext:null, onOpenBoard:vi.fn(), onOpenBaziLiuyao:vi.fn(), onOpenRectification:vi.fn() }));
}
describe('annual scope from synthetic WASM chart', () => {
 it('distinguishes different and matching palaces on two years of one chart',()=>{
  const different=chart(1995,2,15,2,2023), same=chart(1995,2,15,2,2029);
  expect(different.activeSheet.palacesByBranch.map(p=>[p.palaceName,p.branchIndex])).toEqual(same.activeSheet.palacesByBranch.map(p=>[p.palaceName,p.branchIndex]));
  for (const bundle of [different, same]) {
   const summary=bundle.activeSheet.luuNienSummary!;
   expect(bundle.activeSheet.daiHanCycles?.find(c=>c.isCurrent)?.branchIndex).toBe(summary.activeDaiHanPalaceBranch);
  }
  const first=annualScopeReading(different)!; const second=annualScopeReading(same)!;
  expect(first.reading).toContain('Năm 2023');
  expect(first.reading).toContain('nền dài hạn ở chủ đề cung Phu Thê');
  expect(first.reading).toContain('công việc (cung Quan Lộc)');
  expect(second.reading).toContain('Năm 2029');
  expect(second.reading).toContain('đại hạn và tiểu hạn cùng ở cung Phu Thê');
  expect(second.reading).toContain('cả tầng dài hạn và tầng của năm');
  for(const bundle of [different,same]) {
   const value=annualScopeReading(bundle)!;
   show(bundle);
   expect(screen.getByTestId('annual-scope-reading').textContent).toBe(value.reading);
   expect(screen.getByText(/Tử Vi Đẩu Số Tân Biên, phần III mục 1.1–1.2/)).toBeTruthy();
   expect(value.reading).not.toMatch(/mạnh hơn|chắc chắn|tốt|xấu/);
   console.log('ANNUAL_SCOPE',value.reading);
   cleanup();
  }
  const unknown=chart(1995,2,15,2,2023,true);
  expect(annualScopeReading(unknown)).toBeUndefined();
  show(unknown); expect(screen.queryByTestId('annual-scope-reading')).toBeNull(); cleanup();
  // Altered bundles check absent and inconsistent period mappings.
  const absent=structuredClone(different); absent.activeSheet.luuNienSummary!.activeDaiHanPalaceBranch=null;
  expect(annualScopeReading(absent)).toBeUndefined();
  const invalid=structuredClone(different); invalid.activeSheet.luuNienSummary!.tieuHanPalaceBranch=-1;
  expect(annualScopeReading(invalid)).toBeUndefined();
 },90000);
});
