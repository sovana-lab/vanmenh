import { beforeAll, expect, it } from 'vitest';
import { validateBirthInput, validateChartBundleBody } from '../../api/_lib/validation.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import type { ExpertChapter } from '../../api/_lib/expertTypes.js';

beforeAll(async () => { await ensureServerDataReady(); });
const base = { gender: 'male', year: 1992, month: 3, day: 9, hour: 10, minute: 0,
  birthLocation: 'Hà Nội', activeSilo: 'nam-phai', targetYear: 2026 };
it.each([undefined, '', '  ', 'finance_business', 'engineering_tech'])('preserves career choice %s', careerCategory => {
  const birthInput = { ...base, careerCategory };
  const direct = validateBirthInput(birthInput);
  const nested = validateChartBundleBody({ birthInput });
  const expected = careerCategory?.trim() || 'general';
  expect(direct.ok && direct.data.careerCategory).toBe(expected);
  expect(nested.ok && nested.data.birthInput.careerCategory).toBe(expected);
});

it('checks 100 charts for career leakage, chapter integrity and year boundaries', () => {
  const seen = new Set<string>();
  const offsets = new Set<number>();
  const bodies = new Set<string>();
  let empty = 0, tuan = 0, triet = 0;
  for (let i = 0; i < 100; i++) {
    const check = validateBirthInput({ ...base, year: 1950 + i % 70, month: 1 + i % 12,
      day: 1 + i % 27, hour: (i * 7 + Math.floor(i / 12)) % 24, gender: i % 2 ? 'female' : 'male',
      birthTimeMode: i >= 95 ? 'UNKNOWN' : 'EXACT_TIME', careerCategory: '' });
    if (!check.ok) throw Error('invalid case ' + i);
    const result = computeServerChartBundle({ birthInput: check.data, customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 4, 15), rectAnswers: [], rectStatus: null });
    if (!result.ok) throw Error(result.message);
    const report = result.bundle.expertReport as { chapters: ExpertChapter[], mode: string,
      daiHanRoadmap: { isCurrent: boolean, startYear: number, endYear: number }[] };
    expect(JSON.stringify(report)).not.toContain('Tài chính · Kinh doanh');
    expect(JSON.stringify(report)).not.toContain('kiên nhẫn trước tuổi 30');
    if (i >= 95) {
      expect(report.mode).toBe('INVARIANT_ONLY');
      expect(report.chapters).toHaveLength(0);
      continue;
    }
    const sheet = result.bundle.activeSheet as { palacesByBranch: { palaceName: string, majorStars: {name:string}[], tuanTrung:boolean, trietLo:boolean }[], menhBranch:number, thanBranch:number };
    const m = sheet.palacesByBranch[sheet.menhBranch]!;
    bodies.add(sheet.palacesByBranch[sheet.thanBranch]!.palaceName);
    if (!m.majorStars.length) empty++;
    if (m.tuanTrung) tuan++;
    if (m.trietLo) triet++;
    m.majorStars.forEach(s => seen.add(s.name));
    expect(report.chapters).toHaveLength(6);
    const active = report.daiHanRoadmap.filter(d => d.isCurrent);
    expect(active).toHaveLength(1);
    expect(active[0]!.endYear - active[0]!.startYear).toBe(9);
    offsets.add(2026 - active[0]!.startYear);
    expect(report.daiHanRoadmap.every(d => d.isCurrent === (d.startYear <= 2026 && d.endYear >= 2026))).toBe(true);
  }
  console.info({ empty, tuan, triet, stars: seen.size, bodies: bodies.size, offsets: offsets.size });
  expect(Math.min(empty, tuan, triet)).toBeGreaterThan(0);
  expect(bodies.size).toBe(6);
  expect(offsets.size).toBe(10);
}, 300000);
