/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { menhThanReading } from '../src/components/plain-reading/menhThanReading';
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
describe('Mệnh and Thân from synthetic WASM charts', () => {
  it('renders two distinct sourced Mệnh readings and preserves boundaries', () => {
    const found = new Map<string, { bundle: WebFullBundle; date: string }>();
    for (let month=1;month<=12 && found.size<2;month++) for(let hour=0;hour<24 && found.size<2;hour+=2) {
      const bundle=chart(1995,month,15,hour);
      const reading=menhThanReading(bundle);
      if(reading && !found.has(reading.meaning)) found.set(reading.meaning,{bundle,date:`1995-${month}-15 ${hour}:00`});
    }
    expect(found.size).toBe(2);
    const records = [...found.values()];
    expect(records.map(r => r.date)).toEqual(['1995-1-15 16:00', '1995-3-15 8:00']);
    expect(menhThanReading(records[0]!.bundle)?.thanText).toContain('Quan Lộc');
    expect(menhThanReading(records[1]!.bundle)?.thanText).toContain('Tài Bạch');
    expect(menhThanReading(records[0]!.bundle)?.source).toContain('4.2.6');
    expect(menhThanReading(records[1]!.bundle)?.source).toContain('4.2.3');
    for (const {bundle,date} of found.values()) {
      const reading=menhThanReading(bundle)!;
      console.log('MENH_THAN_CASE', date, JSON.stringify(reading));
      show(bundle);
      const section=screen.getByTestId('menh-than-reading');
      expect(section.textContent).toContain(reading.meaning);
      expect(section.textContent).toContain(reading.thanText);
      expect(section.textContent).toContain(reading.source);
      cleanup();
      const borrowed=structuredClone(bundle);
      const palace=borrowed.activeSheet.palacesByBranch.find(p=>p.isMenh)!;
      palace.borrowedMajorStars=palace.majorStars; palace.majorStars=[];
      expect(menhThanReading(borrowed)).toBeUndefined();
      const blocked=structuredClone(bundle); blocked.activeSheet.palacesByBranch.find(p=>p.isMenh)!.trietLo=true;
      expect(menhThanReading(blocked)).toBeUndefined();
      const missing=structuredClone(bundle); missing.effectiveShichenBranch=null;
      show(missing); expect(screen.queryByTestId('menh-than-reading')).toBeNull(); cleanup();
    }
  },90000);
});
