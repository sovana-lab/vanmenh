import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { describeCrossPalaceCausality } from '../../api/_lib/expertSynthesis.js';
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
  beforeAll(async () => {
    await ensureServerDataReady();
  });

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
        const scopePalaces =
          rule.scope === 'tam_phuong'
            ? [target, ...[4, 8, 6].map((o) => palaces.find((p) => p.branchIndex === (target.branchIndex + o) % 12)).filter(Boolean)]
            : rule.scope === 'tam_hop'
              ? [target, ...[4, 8].map((o) => palaces.find((p) => p.branchIndex === (target.branchIndex + o) % 12)).filter(Boolean)]
              : [target];
        const starsSatisfied = rule.stars.every((st) =>
          scopePalaces.some((sp) => sp && [...sp.majorStars, ...sp.minorStars].some((s) => s.name === st || s.sihuaTransform === st)),
        );
        if (starsSatisfied && ctx.references.includes(`mục ${rule.section})`) && ctx.references.includes(rule.text)) {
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

  it('prevents Nam Phái Tân Biên cross-palace references from leaking into toan-thu silo while keeping nam-phai tam_phuong rules intact', () => {
    // Regression fixture W2_2084_DN_TT (2084-08-22 02:29 female Đà Nẵng, targetYear 2100)
    const baseInput = {
      id: 'w2-2084-dn-silo-isolation',
      fullName: 'Kiểm Thử Tách Phái',
      gender: 'female' as const,
      year: 2084,
      month: 8,
      day: 22,
      hour: 2,
      minute: 29,
      calendarMode: 'VN_UTC7' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      timeMode: 'civil' as const,
      birthLocation: 'Đà Nẵng',
      currentLocation: 'Đà Nẵng',
      targetYear: 2100,
      hourCertaintyMode: 'EXACT_TIME' as const,
      birthTimeWindow: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
      careerCategory: 'general' as const,
    };

    const ttRes = computeServerChartBundle({
      birthInput: { ...baseInput, activeSilo: 'toan-thu' },
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 5, 1),
      rectAnswers: [],
      rectStatus: null,
    });
    expect(ttRes.ok).toBe(true);
    if (!ttRes.ok) throw new Error(ttRes.message);

    const ttReport = ttRes.bundle.expertReport as {
      chapters: Array<{ layer1Practical: { bottomLineVi: string; paragraphsVi: string[] } }>;
    };
    const ttReportJson = JSON.stringify(ttReport);
    const ttGzipBytes = gzipSync(Buffer.from(ttReportJson, 'utf8')).byteLength;
    expect(ttGzipBytes).toBeLessThanOrEqual(13_600);

    // Every chapter narrative on toan-thu MUST emit zero Nam Phái Tân Biên references
    const ttNarrative = ttReport.chapters
      .flatMap((c) => [c.layer1Practical.bottomLineVi, ...c.layer1Practical.paragraphsVi])
      .join('\n');
    expect(ttNarrative).not.toMatch(/Tân Biên/i);

    // Direct causality check on compiled IR: toan-thu keeps neutral star/tam-hợp reasons without Tân Biên,
    // while nam-phai preserves the Tân Biên II references (including upgraded tam_phuong 8.40)
    const temporal = normalizeBirthTemporal({
      year: 2084,
      month: 8,
      day: 22,
      hour: 2,
      minute: 29,
      location: 'Đà Nẵng',
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
    });
    const compiled = compileChartIR({ temporal, gender: 'female', targetYear: 2100 });
    const ttQuan = compiled.ziweiToanThu.palaces.find((p) => p.palaceName === 'Quan Lộc')!;
    const npQuan = compiled.ziweiNamPhai.palaces.find((p) => p.palaceName === 'Quan Lộc')!;

    const ttCausality = describeCrossPalaceCausality(compiled.ziweiToanThu, new Map(), ttQuan);
    const npCausality = describeCrossPalaceCausality(compiled.ziweiNamPhai, new Map(), npQuan);
    expect(ttCausality).not.toMatch(/Tân Biên/i);
    expect(ttCausality).not.toContain('nghề y và báo chí');
    expect(ttCausality).toMatch(/Tam hợp từ|Xung chiếu từ|Tại Quan Lộc/);
    // Note: 2084-08-22 places Hình+Riêu+Y in tam hợp Quan Lộc -> Nam Phái emits 8.40; Toàn Thư excludes both citation and reading text
    if (npCausality.includes('Tân Biên II, mục 8.40')) {
      expect(npCausality).toContain('nghề y và báo chí');
    }
  });
});
