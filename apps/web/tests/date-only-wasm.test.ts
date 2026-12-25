/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({computeServerChartBundle} = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});
function chart(year:number, month:number, day:number, hour:number, minute:number, unknown:boolean): WebFullBundle {
  const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year, month, day, hour, minute,
    birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
    lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear:2026,
    hourCertaintyMode:unknown ? 'UNKNOWN' as const : 'EXACT_TIME' as const, birthTimeWindow:'SANG' as const,
    hospitalVerifiedHour:!unknown, lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
  const result = computeServerChartBundle({birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null});
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}
const labels = (bundle:WebFullBundle) => bundle.bazi.pillars.slice(0,3).map(p=>`${p.stemVi} ${p.branchVi}`);
function show(bundle: WebFullBundle) {
  return render(createElement(PlainReadingView, {profile:{...createBlankBirthProfile(), hasBirthDate:true, hasBirthTime:false},
    bundle, isInvariantBundle:false, feedbackChartContext:null, onOpenBoard:vi.fn(), onOpenBaziLiuyao:vi.fn(), onOpenRectification:vi.fn()}));
}
describe('date-only references through WASM to DOM', () => {
  it('shows reference can–chi with boundary limits and keeps both actions', () => {
    for (const [year,month,day] of [[1990,6,15],[2024,8,7]] as const) {
      const samples = [0,8,23].map(hour => chart(year,month,day,hour,0,true));
      expect(labels(samples[0]!)).toEqual(labels(samples[1]!));
      expect(labels(samples[1]!)).toEqual(labels(samples[2]!));
      expect(samples[0]!.effectiveShichenBranch).toBeNull();
      show(samples[0]!);
      const section = screen.getByTestId('plain-three-pillars');
      for (const label of labels(samples[0]!)) expect(section.textContent).toContain(label);
      expect(section.querySelectorAll('dt')).toHaveLength(3);
      expect(screen.getByText(/12 giờ làm mốc tính tham khảo/)).toBeTruthy();
      expect(screen.getByText(/chuyển tiết khí/)).toBeTruthy();
      expect(screen.getByText(/gần 23 giờ/)).toBeTruthy();
      expect(screen.getByRole('button',{name:'Đối chiếu giờ sinh'})).toBeTruthy();
      expect(screen.getByRole('button',{name:'Xem Bát Tự theo ngày sinh'})).toBeTruthy();
      expect(screen.queryByTestId('plain-life-card-su-nghiep')).toBeNull();
      expect(screen.queryByTestId('menh-than-reading')).toBeNull();
      console.log('DATE_REFERENCE',year,month,day,labels(samples[0]!));
      cleanup();
    }
    const ordinaryEarly=chart(1990,6,15,0,30,false), ordinaryNoon=chart(1990,6,15,12,0,false);
    expect(labels(ordinaryEarly)).toEqual(labels(ordinaryNoon));
    const late=chart(1990,6,15,23,30,false);
    expect(labels(late)[2]).not.toBe(labels(ordinaryNoon)[2]);
    const before=chart(2024,8,7,7,5,false), after=chart(2024,8,7,7,30,false);
    expect(labels(before)[1]).not.toBe(labels(after)[1]);
    console.log('BOUNDARY',labels(before),labels(after),'LATE_ZI',labels(late));
  },90000);
});
