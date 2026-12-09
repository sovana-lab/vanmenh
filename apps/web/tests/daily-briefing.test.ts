import { describe, expect, it } from 'vitest';
import { buildDailyPersonalBriefing, gregorianToJdn } from '../src/lib/dailyBriefing';
import { createMockBundle } from './fixtures/mockBundle';

describe('dailyBriefing', () => {
  it('computes exact JDN and sexagenary Can Chi for known anchor 2000-01-01 (Mậu Ngọ)', () => {
    const jdn = gregorianToJdn(2000, 1, 1);
    expect(jdn).toBe(2451545);
    const bundle = createMockBundle('saigon-1968');
    // 2000-01-01 05:00 UTC = 2000-01-01 12:00 UTC+7 (Vietnam)
    const briefing = buildDailyPersonalBriefing(bundle, new Date('2000-01-01T05:00:00Z'));
    expect(briefing.solarDateVi).toBe('01/01/2000');
    expect(briefing.dayCanChiVi).toBe('Mậu Ngọ');
    expect(briefing.dayBranchIndex).toBe(6);
    expect(briefing.dayElementVi).toBe('Thổ');
  });

  it('maps Lưu Nhật to the exact matching palace and produces 3 Hoàng Đạo windows & 30s speech script', () => {
    const bundle = createMockBundle('saigon-1968');
    const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));
    const expectedPalace = bundle.activeSheet.palacesByBranch.find(
      (p) => p.branchIndex === briefing.dayBranchIndex,
    );
    expect(briefing.luuNhatPalaceName).toBe(expectedPalace?.palaceName);
    expect(briefing.hoangDaoHoursVi).toHaveLength(3);
    expect(briefing.doListVi).toHaveLength(3);
    expect(briefing.avoidListVi).toHaveLength(2);
    expect(briefing.speechScriptVi.length).toBeGreaterThan(80);
  });
});
