import { describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { auxiliaryRules } from '../../shared/auxiliaryRules.js';
import { palaceContext } from '../../shared/palaceContext.js';

const HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22] as const;

function compileNamPhaiPalaces(
  year: number,
  month: number,
  day: number,
  hour: number,
  gender: 'male' | 'female',
) {
  const temporal = normalizeBirthTemporal({
    year,
    month,
    day,
    hour,
    minute: 30,
    location: 'Hà Nội',
    calendarMode: 'VN_UTC7',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
  });
  return compileChartIR({ temporal, gender, targetYear: 2026 }).ziweiNamPhai.palaces;
}

describe('shared/auxiliaryRules reachability & safety invariants (real WASM)', () => {
  it('contains zero safety-blocked or mathematically impossible rules (14.43, 15.2.41, II.11)', () => {
    expect(auxiliaryRules.length).toBeGreaterThanOrEqual(40);
    for (const rule of auxiliaryRules) {
      expect(rule.section).not.toBe('14.43');
      expect(rule.section).not.toBe('15.2.41');
      expect(rule.palace).not.toBe('Tật Ách');
      expect(rule.section.startsWith('11.')).toBe(false);
    }
  });

  it('proves 100% of auxiliaryRules (every local & tam_phuong entry) are reachable on real Nam Phái WASM charts', () => {
    const hitCount = new Map<number, number>();
    const ruleIndex = auxiliaryRules.map((rule, idx) => ({ idx, rule }));

    const probeChart = (
      year: number,
      month: number,
      day: number,
      hour: number,
      gender: 'male' | 'female',
    ) => {
      const palaces = compileNamPhaiPalaces(year, month, day, hour, gender);
      for (const { idx, rule } of ruleIndex) {
        if ((hitCount.get(idx) ?? 0) > 0) continue;
        const target = palaces.find(
          (p) => (p.palaceName === 'Giao Hữu' ? 'Nô Bộc' : p.palaceName) === rule.palace,
        );
        if (!target) continue;
        const ctx = palaceContext(target, palaces);
        if (ctx.references.includes(`mục ${rule.section})`) && ctx.references.includes(rule.text)) {
          hitCount.set(idx, (hitCount.get(idx) ?? 0) + 1);
        }
      }
    };

    // 1) Broad 12-year × 12-month × 12-hour real WASM sweep covering all 10 stems, 12 year branches,
    // 12 lunar months, 12 shichen hours, varied days & both genders (1,728 real charts).
    for (let y = 1984; y < 1996; y++) {
      for (let mo = 1; mo <= 12; mo++) {
        for (let hi = 0; hi < 12; hi++) {
          const day = ((y * 5 + mo * 7 + hi * 3) % 28) + 1;
          probeChart(y, mo, day, HOURS[hi]!, (y + mo + hi) % 2 === 0 ? 'male' : 'female');
        }
      }
    }

    // 2) Targeted real-WASM probes for rare multi-star strict đồng cung rules
    // (e.g., 8.23 Tham+Khúc at Hợi/Tý, 8.35 5-star Xương+Khúc+Tấu+Long+Phượng in Quý Mão,
    // 14.39 Tướng+Đào+Hồng at Tý/Ngọ, 14.48 Lộc+Mã+Thanh Long).
    const rareWitnessCharts: ReadonlyArray<readonly [number, number, number, number, 'male' | 'female']> = [
      [1984, 2, 7, 14, 'male'],
      [1963, 7, 15, 6, 'male'],
      [1987, 2, 15, 0, 'male'],
      [1995, 9, 11, 4, 'female'],
    ];
    for (const [y, mo, d, h, g] of rareWitnessCharts) {
      probeChart(y, mo, d, h, g);
    }

    const unreachable = ruleIndex
      .filter(({ idx }) => (hitCount.get(idx) ?? 0) === 0)
      .map(({ idx, rule }) => `#${idx} ${rule.palace} ${rule.section} (${rule.scope ?? 'local'}): ${rule.stars.join('+')}`);

    expect(unreachable).toEqual([]);
    expect(hitCount.size).toBe(auxiliaryRules.length);
  });
});
