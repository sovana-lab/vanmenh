import { beforeAll, describe, expect, it } from 'vitest';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
import { normalizeBirthTemporal } from 'sovana-geo-time';

type Pillars = { year?: string; month?: string; day?: string; hour?: string };

function pillars(date: string, time: string): Pillars {
  const result = executeAgentOracleAction({
    action: 'chart',
    date,
    time,
    location: 'Hà Nội',
    targetYear: 2026,
  });
  if (!result.ok) throw new Error(result.message);
  const list = (result.payload as any).bazi.pillars as Array<{ role?: string; stemBranch?: string }>;
  const pick = (role: string) => list.find(p => p.role === role)?.stemBranch;
  return { year: pick('Năm'), month: pick('Tháng'), day: pick('Ngày'), hour: pick('Giờ') };
}

beforeAll(async () => {
  await ensureServerDataReady();
});

// The UI labels the unknown-hour chart "3 trụ theo ngày", not "bất biến".
// These cases pin why: the date alone does not fix year/month on a solar-term
// boundary day, nor the day pillar for a 23:00–23:59 clock.
describe('offline kernel: date-only pillars depend on the boundary', () => {
  it('keeps year, month and day pillars equal at 00:30 and 12:00 away from a boundary', () => {
    const first = pillars('1990-06-15', '00:30');
    const second = pillars('1990-06-15', '12:00');
    expect([first.year, first.month, first.day]).toEqual([second.year, second.month, second.day]);
  });

  it('moves the day pillar once the clock crosses 23:00', () => {
    const late = pillars('1990-06-15', '23:30');
    const noon = pillars('1990-06-15', '12:00');
    expect(late.day).not.toBe(noon.day);
    expect(late.year).toBe(noon.year);
    expect(late.month).toBe(noon.month);
  });

  it('moves year and month pillars on the Lập Xuân boundary day', () => {
    const early = pillars('1985-02-04', '00:30');
    const noon = pillars('1985-02-04', '12:00');
    expect(early.year).not.toBe(noon.year);
    expect(early.month).not.toBe(noon.month);
    expect(early.day).toBe(noon.day);
  });

  it('checks the unmodified geo-time kernel within a civil two-hour branch on a solar-term day', () => {
    const at = (minute: number) => normalizeBirthTemporal({ year: 2024, month: 8, day: 7, hour: 7, minute, location: 'Hà Nội', calendarMode: 'VN_HISTORICAL' });
    const first = at(5), second = at(30);
    expect(first.pillars.hourPillar.labelVi).toBe(second.pillars.hourPillar.labelVi);
    expect(first.pillars.baziMonthPillar.labelVi).not.toBe(second.pillars.baziMonthPillar.labelVi);
    expect(first.pillars.baziYearPillar.labelVi).toBe(second.pillars.baziYearPillar.labelVi);
    expect(first.pillars.dayPillar.labelVi).toBe(second.pillars.dayPillar.labelVi);
    expect(first.pillars.baziMonthPillar.labelVi).toBe('Tân Mùi');
    expect(second.pillars.baziMonthPillar.labelVi).toBe('Nhâm Thân');
  });

  it('keeps the four pillars equal within the same branch on an ordinary comparison day', () => {
    expect(pillars('2024-08-08', '07:00')).toEqual(pillars('2024-08-08', '07:59'));
  });

  it('exposes the same month transition through the Vận Mệnh Oracle path', () => {
    const before = pillars('2024-08-07', '07:05');
    const after = pillars('2024-08-07', '07:30');
    expect(before.hour).toBe(after.hour);
    expect(before.month).not.toBe(after.month);
    expect(before.year).toBe(after.year);
    expect(before.day).toBe(after.day);
    expect(before.month).toBe('Tân Mùi');
    expect(after.month).toBe('Nhâm Thân');
  });
});
