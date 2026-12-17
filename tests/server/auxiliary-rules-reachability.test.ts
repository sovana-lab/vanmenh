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
  }, 15_000);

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

    // [42] Unconditional Nam Phái II.8.40 witness check: find a real WASM chart where Hình or Riêu+Y is directly in Quan Lộc
    // and assert Nam Phái emits BOTH citation and reading text while Toàn Thư excludes both.
    let found840Witness = false;
    for (let y = 1984; y <= 1995 && !found840Witness; y++) {
      for (let mo = 1; mo <= 12 && !found840Witness; mo++) {
        for (const h of HOURS) {
          const t = normalizeBirthTemporal({
            year: y,
            month: mo,
            day: 15,
            hour: h,
            minute: 30,
            location: 'Hà Nội',
            calendarMode: 'VN_UTC7',
            leapMonthPolicy: 'keep',
            lateZiPolicy: 'next-day',
            timeMode: 'civil',
          });
          const ir = compileChartIR({ temporal: t, gender: 'male', targetYear: 2026 });
          const npQ = ir.ziweiNamPhai.palaces.find((p) => p.palaceName === 'Quan Lộc')!;
          const npHasDirect = [...npQ.majorStars, ...npQ.minorStars].some(
            (s) => s.name === 'Thiên Hình' || s.name === 'Thiên Riêu',
          );
          if (!npHasDirect) continue;
          const npText = describeCrossPalaceCausality(ir.ziweiNamPhai, new Map(), npQ);
          if (!npText.includes('Tân Biên II, mục 8.40')) continue;
          found840Witness = true;
          expect(npText).toContain('Tân Biên II, mục 8.40');
          expect(npText).toContain('nghề y và báo chí');
          const ttSamePlacement = describeCrossPalaceCausality(
            { ...ir.ziweiNamPhai, silo: 'toan-thu' },
            new Map(),
            npQ,
          );
          expect(ttSamePlacement).not.toMatch(/Tân Biên|mục 8\.40|nghề y và báo chí/i);
          const ttQ = ir.ziweiToanThu.palaces.find((p) => p.palaceName === 'Quan Lộc')!;
          const ttText = describeCrossPalaceCausality(ir.ziweiToanThu, new Map(), ttQ);
          expect(ttText).not.toMatch(/Tân Biên|mục 8\.40|nghề y và báo chí/i);
          break;
        }
      }
    }
    expect(found840Witness).toBe(true);
    expect(npCausality).toBeTypeOf('string');

    // [35] Remote-only split (Riêu+Y in one trine, Hình in the other trine, none directly in Quan Lộc) MUST NOT emit 8.40
    const syntheticChart = [
      { palaceName: 'Quan Lộc', branchIndex: 0, majorStars: [], minorStars: [] },
      {
        palaceName: 'Mệnh',
        branchIndex: 4,
        majorStars: [],
        minorStars: [{ name: 'Thiên Riêu' }, { name: 'Thiên Y' }],
      },
      {
        palaceName: 'Tài Bạch',
        branchIndex: 8,
        majorStars: [],
        minorStars: [{ name: 'Thiên Hình' }],
      },
    ];
    const remoteOnlyCtx = palaceContext(syntheticChart[0]!, syntheticChart);
    expect(remoteOnlyCtx.references).not.toContain('mục 8.40');

    // Direct one-side in Quan Lộc + complementary side in trine MUST emit 8.40
    const directSideChart = [
      { palaceName: 'Quan Lộc', branchIndex: 0, majorStars: [], minorStars: [{ name: 'Thiên Hình' }] },
      {
        palaceName: 'Mệnh',
        branchIndex: 4,
        majorStars: [],
        minorStars: [{ name: 'Thiên Riêu' }, { name: 'Thiên Y' }],
      },
      { palaceName: 'Tài Bạch', branchIndex: 8, majorStars: [], minorStars: [] },
    ];
    const directSideCtx = palaceContext(directSideChart[0]!, directSideChart);
    expect(directSideCtx.references).toContain('mục 8.40');

    // [01] Non-Nam-Phái silos MUST NOT receive Nam Phái Tân Biên section adjustments (12.5/6.1.43/10.5/4.2.9/6.1.45/19.2.9/8.25) in reasons
    const tbSunMoonKy = {
      palaceName: 'Tài Bạch',
      branchIndex: 1,
      majorStars: [
        { name: 'Thái Dương', brightness: 'Đắc', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' },
      ],
      minorStars: [],
    };
    const npTbCtx = palaceContext(tbSunMoonKy, [tbSunMoonKy], { includeNamPhaiExceptions: true });
    expect(npTbCtx.explanation).toContain('Hóa Kỵ theo mục 12.5');
    const nonNpTbCtx = palaceContext(tbSunMoonKy, [tbSunMoonKy], { includeNamPhaiExceptions: false });
    expect(nonNpTbCtx.explanation).not.toContain('Hóa Kỵ theo mục 12.5');
    expect(nonNpTbCtx.explanation).toContain('cần lưu ý Hóa Kỵ');

    const ttSheet = structuredClone(compiled.ziweiToanThu);
    const ttTb = ttSheet.palaces.find((p) => p.palaceName === 'Tài Bạch')!;
    ttTb.branchIndex = 1;
    ttTb.majorStars = [
      { name: 'Thái Dương', brightness: 'Đắc', sihuaTransform: null, group: 'major', category: 'major' } as never,
      { name: 'Thái Âm', brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ', group: 'major', category: 'major' } as never,
    ];
    ttTb.minorStars = [];
    const ttTbCausality = describeCrossPalaceCausality(ttSheet, new Map(), ttTb);
    expect(ttTbCausality).not.toMatch(/theo mục|trong tổ hợp mục|Tân Biên|12\.5/i);
    expect(ttTbCausality).toContain('cần lưu ý Hóa Kỵ');
  });
});
