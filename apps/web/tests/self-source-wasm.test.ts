/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile } from '../src/lib/urlState';


import { selfSourceReading } from '../src/components/plain-reading/selfSourceReading';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  const data = await import(/* @vite-ignore */ dataModule);
  await data.ensureServerDataReady();
});
describe('synthetic WASM to self reading', () => {
  it('finds two different source readings in computed charts', () => {
    const found = new Map<string, {bundle: WebFullBundle; date: string}>();
    for (let month = 1; month <= 12 && found.size < 2; month++) for (let hour = 0; hour < 24 && found.size < 2; hour += 2) {
      const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year:1995, month, day:15, hour, minute:0,
        birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
        lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear:2026,
        hourCertaintyMode:'EXACT_TIME' as const, birthTimeWindow:'SANG' as const, hospitalVerifiedHour:true,
        lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
      const result = computeServerChartBundle({ birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null });
      if (!result.ok) throw new Error(result.message);
      const bundle = result.bundle as unknown as WebFullBundle;
      const reading = selfSourceReading(bundle);
      if (reading) found.set(reading.reading, {bundle, date:`1995-${month}-15 ${hour}:00`});
    }
    expect(found.size).toBeGreaterThanOrEqual(2);
    const values = [...found.values()];
    for (const { bundle } of values) {
      const reading = selfSourceReading(bundle)!;
      render(createElement(PlainReadingView, { profile: { ...createBlankBirthProfile(), hasBirthDate:true, hasBirthTime:true }, bundle, isInvariantBundle:false, feedbackChartContext:null, onOpenBoard:vi.fn(), onOpenBaziLiuyao:vi.fn(), onOpenRectification:vi.fn() }));
      expect(screen.getByTestId('self-source-reading').textContent).toContain(reading.reading);
      expect(screen.getByTestId('self-source-reading').textContent).toContain(reading.source);
      cleanup();
    }
    const missing = structuredClone(values[0]!.bundle); missing.effectiveShichenBranch = null;
    expect(selfSourceReading(missing)).toBeUndefined();
    render(createElement(PlainReadingView, { profile: { ...createBlankBirthProfile(), hasBirthDate:true, hasBirthTime:false }, bundle:missing, isInvariantBundle:false, feedbackChartContext:null, onOpenBoard:vi.fn(), onOpenBaziLiuyao:vi.fn(), onOpenRectification:vi.fn() }));
    expect(screen.queryByTestId('self-source-reading')).toBeNull();
    cleanup();
    const borrowed = structuredClone(values[0]!.bundle);
    const p = borrowed.activeSheet.palacesByBranch.find(p => p.palaceName === 'Phúc Đức')!;
    p.borrowedMajorStars = p.majorStars; p.majorStars = [];
    expect(selfSourceReading(borrowed)).toBeUndefined();
  }, 90000);
});
