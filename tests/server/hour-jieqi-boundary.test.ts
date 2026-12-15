import { beforeAll, describe, expect, it } from 'vitest';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';

type Pillars = { year?: string; month?: string; day?: string };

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
  return { year: pick('Năm'), month: pick('Tháng'), day: pick('Ngày') };
}

beforeAll(async () => {
  await ensureServerDataReady();
});

// The UI labels the unknown-hour chart "3 trụ theo ngày", not "bất biến".
// These cases pin why: the date alone does not fix year/month on a solar-term
// boundary day, nor the day pillar for a 23:00–23:59 clock.
describe('offline kernel: date-only pillars depend on the boundary', () => {
  it('keeps year, month and day pillars equal at 00:30 and 12:00 away from a boundary', () => {
    expect(pillars('1990-06-15', '00:30')).toEqual(pillars('1990-06-15', '12:00'));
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
});
