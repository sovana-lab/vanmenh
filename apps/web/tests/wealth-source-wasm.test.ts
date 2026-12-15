/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { wealthSourceReadings } from '../src/components/plain-reading/wealthSourceReadings';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});
const renderReading = (bundle: WebFullBundle) => render(createElement(PlainReadingView, {
  profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true }, bundle,
  isInvariantBundle: false, feedbackChartContext: null, onOpenBoard: vi.fn(),
  onOpenBaziLiuyao: vi.fn(), onOpenRectification: vi.fn(),
}));
describe('Tài–Điền source readings from synthetic WASM charts', () => {
  it('shows each direct placement in DOM and rejects altered near misses', () => {
    const found = new Map<string, WebFullBundle>();
    for (let month = 1; month <= 12 && found.size < 2; month++) for (let hour = 0; hour < 24 && found.size < 2; hour += 2) {
      const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year:1995, month, day:15, hour, minute:0,
        birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
        lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear:2026,
        hourCertaintyMode:'EXACT_TIME' as const, birthTimeWindow:'SANG' as const, hospitalVerifiedHour:true,
        lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
      const result = computeServerChartBundle({birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null});
      if (!result.ok) throw new Error(result.message);
      const bundle = result.bundle as WebFullBundle;
      for (const note of wealthSourceReadings(bundle)) if (['7.22', '12.24'].includes(note.section) && !found.has(note.section)) found.set(note.section, bundle);
    }
    expect([...found.keys()].sort()).toEqual(['12.24', '7.22']);
    for (const [section, bundle] of found) {
      const note = wealthSourceReadings(bundle).find(n => n.section === section)!;
      renderReading(bundle);
      expect(screen.getByTestId(`wealth-source-${section}`).textContent).toContain(note.reading);
      expect(screen.getByTestId(`wealth-source-${section}`).textContent).toContain(note.source);
      cleanup();
      // Alter a real computed bundle: move the resident to a different palace.
      const moved = structuredClone(bundle);
      const target = moved.activeSheet.palacesByBranch.find(p => p.palaceName === note.palace)!;
      const star = target.minorStars.find(s => s.name === note.star)!;
      target.minorStars = target.minorStars.filter(s => s.name !== note.star);
      moved.activeSheet.palacesByBranch.find(p => p.palaceName !== note.palace)!.minorStars.push(star);
      expect(wealthSourceReadings(moved).some(n => n.section === section)).toBe(false);
      // The same star exposed only as borrowed is not a resident.
      target.borrowedMajorStars.push(star);
      expect(wealthSourceReadings(moved).some(n => n.section === section)).toBe(false);
      const blocked = structuredClone(bundle);
      blocked.activeSheet.palacesByBranch.find(p => p.palaceName === note.palace)!.tuanTrung = true;
      expect(wealthSourceReadings(blocked).some(n => n.section === section)).toBe(false);
      const missing = structuredClone(bundle); missing.effectiveShichenBranch = null;
      expect(wealthSourceReadings(missing)).toEqual([]);
      renderReading(missing);
      expect(screen.queryByTestId(`wealth-source-${section}`)).toBeNull();
      cleanup();
    }
  }, 90000);
  it('requires both Tuần and Triệt in Điền Trạch for the reviewed 7.33 reading', () => {
    const birthInput = {
      id: 'synthetic', fullName: '', gender: 'male' as const, year: 1994, month: 2, day: 15, hour: 16, minute: 0,
      birthLocation: 'Hà Nội', currentLocation: '', calendarMode: 'VN_UTC7' as const,
      leapMonthPolicy: 'keep' as const, lateZiPolicy: 'next-day' as const, timeMode: 'civil' as const,
      activeSilo: 'nam-phai' as const, targetYear: 2026,
      hourCertaintyMode: 'EXACT_TIME' as const, birthTimeWindow: 'SANG' as const,
      hospitalVerifiedHour: false, lockedShichenBranch: null, careerCategory: 'engineering_tech' as const,
    };
    const result = computeServerChartBundle({
      birthInput, customCoinLines: null, inquiryNowMs: Date.UTC(2026, 0, 1), rectAnswers: [], rectStatus: null,
    });
    if (!result.ok) throw new Error(result.message);
    const both = result.bundle as WebFullBundle;
    expect(both.activeSheet.palacesByBranch.find(p => p.palaceName === 'Điền Trạch'))
      .toMatchObject({ tuanTrung: true, trietLo: true });
    const note = wealthSourceReadings(both).find(n => n.section === '7.33');
    expect(note).toMatchObject({ palace: 'Điền Trạch', section: '7.33' });
    renderReading(both);
    const entry = screen.getByTestId('wealth-source-7.33');
    expect(entry.textContent).toContain('tự gây dựng');
    expect(entry.textContent).toContain('phần II mục 7.33');
    cleanup();
    for (const blocker of ['tuanTrung', 'trietLo'] as const) {
      const one = structuredClone(both);
      one.activeSheet.palacesByBranch.find(p => p.palaceName === 'Điền Trạch')![blocker] = false;
      expect(wealthSourceReadings(one).some(n => n.section === '7.33')).toBe(false);
      renderReading(one);
      expect(screen.queryByTestId('wealth-source-7.33')).toBeNull();
      cleanup();
    }
  }, 90000);
});
