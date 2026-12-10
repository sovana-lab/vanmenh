import { describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castZiweiChart } from 'sovana-kernel';
import { STAR_EVERYDAY_SYMBOLISM } from '../../apps/web/src/lib/everydaySymbolism';
import { lookupGlossaryTerm } from '../../apps/web/src/lib/hanVietGlossary';

describe('CI Star Dictionary 100% Engine Coverage', () => {
  it('covers 100% of all stars emitted by sovana-kernel across all 3 silos', () => {
    const emittedStars = new Set<string>();
    const sampleYears = [1984, 1988, 1992, 1996, 2000, 2006];
    const sampleHours = [0, 4, 10, 16, 22];

    for (const year of sampleYears) {
      for (const hour of sampleHours) {
        for (const gender of ['male', 'female'] as const) {
          const temporal = normalizeBirthTemporal({
            year,
            month: ((year + hour) % 12) + 1,
            day: 15,
            hour,
            minute: 30,
            calendarMode: 'VN_HISTORICAL',
            location: { name: 'Hà Nội' },
          });
          for (const silo of ['nam-phai', 'bac-phai-phi-tinh', 'toan-thu'] as const) {
            const chart = castZiweiChart(temporal, gender, silo);
            for (const palace of chart.palaces) {
              for (const star of palace.majorStars) emittedStars.add(star.name);
              for (const star of palace.minorStars) emittedStars.add(star.name);
            }
          }
        }
      }
    }

    expect(emittedStars.size).toBeGreaterThanOrEqual(105);

    const missingFromSymbolism: string[] = [];
    const missingFromGlossary: string[] = [];
    for (const starName of emittedStars) {
      if (!STAR_EVERYDAY_SYMBOLISM[starName]) {
        missingFromSymbolism.push(starName);
      }
      if (!lookupGlossaryTerm(starName)) {
        missingFromGlossary.push(starName);
      }
    }

    expect(missingFromSymbolism).toEqual([]);
    expect(missingFromGlossary).toEqual([]);
  });
});
