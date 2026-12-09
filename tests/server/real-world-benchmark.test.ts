import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

interface PalaceCheck {
  palaceName: string;
  stars: string[];
  tuanTrung?: boolean;
  trietLo?: boolean;
}

interface BenchmarkCase {
  caseId: string;
  source: string;
  knownTrueBranchIndex?: number;
  birthInput: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    gender: 'male' | 'female';
    targetYear: number;
  };
  expectedParity: {
    menhBranchVi: string;
    thanBranchVi: string;
    cucNameVi: string;
    keyPalaceChecks: PalaceCheck[];
  };
  reportedConcernVi: string;
  expectedSignals: {
    watchedPalaces: string[];
    mustNotClaimAllGood: boolean;
  };
}

interface BenchmarkFixture {
  version: string;
  cases: BenchmarkCase[];
}

function makeValidatedInput(c: BenchmarkCase): ValidatedBirthInput {
  return {
    id: c.caseId,
    fullName: c.caseId,
    gender: c.birthInput.gender,
    year: c.birthInput.year,
    month: c.birthInput.month,
    day: c.birthInput.day,
    hour: c.birthInput.hour,
    minute: c.birthInput.minute,
    birthLocation: 'Hà Nội',
    currentLocation: '',
    calendarMode: 'VN_UTC7',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    activeSilo: 'nam-phai',
    targetYear: c.birthInput.targetYear,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech',
  };
}

function stdDev(nums: number[]): number {
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

describe('Real-World Tu Vi Benchmark (Parity + Blind-Spot Fix + Anti-Barnum + Zero-PII)', () => {
  const fixturePath = resolve(__dirname, '../fixtures/real_world_threads_benchmark.json');
  const rawFixtureText = readFileSync(fixturePath, 'utf8');
  const fixture = JSON.parse(rawFixtureText) as BenchmarkFixture;

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('enforces Zero-PII across the entire benchmark fixture (no emails, phones, @handles, or real names)', () => {
    const piiPatterns: Array<{ name: string; re: RegExp }> = [
      { name: 'email', re: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/ },
      { name: 'vn-phone', re: /(?:\+84|0)(?:3|5|7|8|9)\d{8}\b/ },
      { name: 'social-handle', re: /(?:^|[\s"])@[a-zA-Z0-9._]{2,}/ },
      { name: 'threads-url', re: /threads\.net\/@/i },
      { name: 'facebook-url', re: /facebook\.com\//i },
      { name: 'pii-field-key', re: /"(?:fullName|username|handle|author|email|phone|sdt)"\s*:/i },
    ];
    for (const { name, re } of piiPatterns) {
      expect(rawFixtureText, `Zero-PII violation: detected ${name}`).not.toMatch(re);
    }
  });

  it('matches 100% chart parity, fixes 2 scoring blind spots (CASE-01 & CASE-04), and achieves Anti-Barnum spread & hit-rate', () => {
    const summaryRows: Array<{
      caseId: string;
      minScore: number;
      maxScore: number;
      spread: number;
      sd: number;
      lowestPalace: string;
      highestPalace: string;
      tuHuyetPalace: string;
      concernHit: boolean;
    }> = [];

    for (const c of fixture.cases) {
      const res = computeServerChartBundle({
        birthInput: makeValidatedInput(c),
        rectAnswers: [],
        rectStatus: 'HOSPITAL_VERIFIED',
      });
      expect(res.ok, `${c.caseId} bundle ok`).toBe(true);
      if (!res.ok) continue;
      const bundle = res.bundle;

      const sheet = bundle.activeSheet;
      const menhPalace = sheet.palacesByBranch.find((p) => p.isMenh);
      const thanPalace = sheet.palacesByBranch.find((p) => p.isThan);

      // Layer 1: Chart Parity
      expect(menhPalace?.branchVi, `${c.caseId} Mệnh branch`).toBe(c.expectedParity.menhBranchVi);
      expect(thanPalace?.branchVi, `${c.caseId} Thân branch`).toBe(c.expectedParity.thanBranchVi);
      expect(sheet.cucNameVi.toLowerCase(), `${c.caseId} Cục`).toBe(
        c.expectedParity.cucNameVi.toLowerCase(),
      );

      for (const check of c.expectedParity.keyPalaceChecks) {
        const p = sheet.palacesByBranch.find((x) => x.palaceName === check.palaceName);
        expect(p, `${c.caseId} palace ${check.palaceName} exists`).toBeDefined();
        if (!p) continue;
        const allStarNames = [
          ...p.majorStars.map((s) => s.name),
          ...p.minorStars.map((s) => s.name),
        ];
        for (const star of check.stars) {
          expect(allStarNames, `${c.caseId} ${check.palaceName} missing ${star}`).toContain(star);
        }
        if (check.tuanTrung !== undefined) {
          expect(p.tuanTrung, `${c.caseId} ${check.palaceName} Tuần`).toBe(check.tuanTrung);
        }
        if (check.trietLo !== undefined) {
          expect(p.trietLo, `${c.caseId} ${check.palaceName} Triệt`).toBe(check.trietLo);
        }
      }

      // Layer 2: Anti-Barnum Score Spread (>= 18) & 2 Blind-Spot Regressions
      const report = bundle.expertReport;
      expect(report, `${c.caseId} has expertReport`).toBeDefined();
      const scores = report!.palaceScores;
      expect(scores.length).toBe(12);

      if (c.knownTrueBranchIndex !== undefined) {
        expect(bundle.effectiveShichenBranch, `${c.caseId} knownTrueBranchIndex`).toBe(
          c.knownTrueBranchIndex,
        );
      }

      if (c.caseId === 'CASE-04') {
        const phuThe = scores.find((s) => s.palaceName === 'Phu Thê');
        expect(phuThe, 'CASE-04 Phu Thê score exists').toBeDefined();
        expect(phuThe!.score, 'CASE-04 Phu Thê (Địa Kiếp) must be capped <= 76 (was 96)').toBeLessThanOrEqual(76);
        expect(phuThe!.catTrungTangSatVi, 'CASE-04 Phu Thê must trigger Cát trung tàng Sát').toBeTruthy();
      }

      if (c.caseId === 'CASE-01') {
        const phuThe = scores.find((s) => s.palaceName === 'Phu Thê');
        expect(phuThe, 'CASE-01 Phu Thê score exists').toBeDefined();
        expect(
          phuThe!.score,
          'CASE-01 Phu Thê (Đà La H + Địa Không + Thiên Hình + Cô Thần) must drop <= 64',
        ).toBeLessThanOrEqual(64);
        expect(phuThe!.catTrungTangSatVi, 'CASE-01 Phu Thê must trigger Cát trung tàng Sát').toBeTruthy();
      }

      const numericScores = scores.map((s) => s.score);
      const minScore = Math.min(...numericScores);
      const maxScore = Math.max(...numericScores);
      const spread = maxScore - minScore;
      const sd = Number(stdDev(numericScores).toFixed(2));

      if (c.caseId === 'CASE-01') {
        expect(minScore, 'CASE-01 chart must drop below 65 on warning palace').toBeLessThan(65);
      }

      const sortedAsc = [...scores].sort((a, b) => a.score - b.score);
      const sortedDesc = [...scores].sort((a, b) => b.score - a.score);
      const lowestPalace = sortedAsc[0]!;
      const highestPalace = sortedDesc[0]!;

      // Ensure scoring differentiates palaces instead of flattering everything equally
      expect(spread, `${c.caseId} score spread >= 18`).toBeGreaterThanOrEqual(18);

      // Layer 3: Real-World Hit-Rate (bottom-4 palaces or Tu Huyet alert catches user's watched palaces)
      const bottom4Names = new Set(sortedAsc.slice(0, 4).map((s) => s.palaceName));
      const tuHuyetPalace = report!.headline?.tuHuyetAlert?.palaceName ?? '';
      const concernHit =
        c.expectedSignals.watchedPalaces.some((wp) => bottom4Names.has(wp)) ||
        c.expectedSignals.watchedPalaces.includes(tuHuyetPalace);

      summaryRows.push({
        caseId: c.caseId,
        minScore,
        maxScore,
        spread,
        sd,
        lowestPalace: `${lowestPalace.palaceName}(${lowestPalace.score})`,
        highestPalace: `${highestPalace.palaceName}(${highestPalace.score})`,
        tuHuyetPalace,
        concernHit,
      });
    }

    const hitCount = summaryRows.filter((r) => r.concernHit).length;
    const avgSpread = Number(
      (summaryRows.reduce((a, r) => a + r.spread, 0) / summaryRows.length).toFixed(1),
    );
    const avgSd = Number(
      (summaryRows.reduce((a, r) => a + r.sd, 0) / summaryRows.length).toFixed(2),
    );

    console.info(`\n=== REAL-WORLD ${summaryRows.length}-CASE BENCHMARK SUMMARY ===`);
    console.table(summaryRows);
    console.info(
      `Parity: ${summaryRows.length}/${summaryRows.length} (100%) | Avg Spread: ${avgSpread} pts | Avg StdDev: ${avgSd} | Concern Hit-Rate: ${hitCount}/${summaryRows.length}`,
    );

    expect(hitCount).toBeGreaterThanOrEqual(Math.ceil(summaryRows.length * 0.75));
  });
});
