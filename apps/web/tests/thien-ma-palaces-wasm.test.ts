/** @vitest-environment jsdom */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { careerRelationshipSourceReadings } from '../src/components/plain-reading/careerRelationshipSourceReadings';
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
describe('Thien Ma in two palaces from computed charts', () => {
  it('renders two palace-specific meanings and rejects altered near misses', () => {
    const found = new Map<string, {bundle: WebFullBundle; date: string}>();
    for (let month = 1; month <= 12 && found.size < 2; month++) for (let hour = 0; hour < 24 && found.size < 2; hour += 2) {
      const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year:1995, month, day:15, hour, minute:0,
        birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
        lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear:2026,
        hourCertaintyMode:'EXACT_TIME' as const, birthTimeWindow:'SANG' as const, hospitalVerifiedHour:true,
        lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
      const result = computeServerChartBundle({birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null});
      if (!result.ok) throw new Error(result.message);
      const bundle = result.bundle as WebFullBundle;
      for (const note of careerRelationshipSourceReadings(bundle)) if (['8.22', '14.24'].includes(note.section) && !found.has(note.section)) found.set(note.section, {bundle,date:`1995-${month}-15 ${hour}:00`});
    }
    expect([...found.keys()].sort()).toEqual(['14.24', '8.22']);
    expect(found.get('8.22')?.date).toBe('1995-2-15 2:00');
    expect(found.get('14.24')?.date).toBe('1995-2-15 14:00');
    for (const [section, {bundle, date}] of found) {
      const note = careerRelationshipSourceReadings(bundle).find(n => n.section === section)!;
      console.log('THIEN_MA_CASE', section, date, note.term, note.condition, note.meaning);
      renderReading(bundle);
      const card = screen.getByTestId(`plain-life-card-${note.palace === 'Quan Lộc' ? 'su-nghiep' : 'tinh-cam'}`);
      const shown = within(card).getByTestId(`career-relationship-source-${section}`);
      expect(shown.textContent).toContain(section === '8.22' ? 'công việc có tính di chuyển' : 'gặp gỡ của vợ chồng với nơi xa');
      expect(shown.textContent).toContain(note.meaning);
      expect(shown.textContent).toContain(note.source);
      cleanup();
      const changed = structuredClone(bundle);
      const target = changed.activeSheet.palacesByBranch.find(p => p.palaceName === note.palace)!;
      const resident = [...target.majorStars, ...target.minorStars].find(s => s.name === note.term)!;
      target.majorStars = target.majorStars.filter(s => s.name !== note.term);
      target.minorStars = target.minorStars.filter(s => s.name !== note.term);
      changed.activeSheet.palacesByBranch.find(p => p.palaceName !== note.palace)!.minorStars.push(resident);
      target.borrowedMajorStars.push(resident);
      expect(careerRelationshipSourceReadings(changed).some(n => n.section === section)).toBe(false);
      renderReading(changed);
      expect(screen.queryByTestId(`career-relationship-source-${section}`)).toBeNull();
      cleanup();
      const blocked = structuredClone(bundle);
      blocked.activeSheet.palacesByBranch.find(p => p.palaceName === note.palace)!.trietLo = true;
      expect(careerRelationshipSourceReadings(blocked).some(n => n.section === section)).toBe(false);
      const missing = structuredClone(bundle); missing.effectiveShichenBranch = null;
      expect(careerRelationshipSourceReadings(missing)).toEqual([]);
      renderReading(missing);
      expect(screen.queryByTestId(`career-relationship-source-${section}`)).toBeNull();
      cleanup();
    }
  }, 90000);
});
