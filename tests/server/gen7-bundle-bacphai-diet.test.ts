import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { buildSolverSafeInvariantBazi, computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady, getKbRuleMap } from '../../api/_lib/data.js';
import { projectInvariantThreePillarBazi } from '../../api/_lib/invariantSanitizer.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const BAC_PHAI_WIRE_BUDGET_BYTES = 240_000;
const FIXED_INQUIRY_MS = 1_770_000_000_000;

const FORBIDDEN_ORGAN_PATHOLOGY_RE =
  /tim mạch|huyết áp|đường huyết|dạ dày|tiêu hóa|thận thủy|gan thận|gan mật|phòng bệnh sớm|ung thư|đột quỵ|tiểu đường/i;
const FORBIDDEN_II11_RE = /\b11\.[12](?:\.\d+)?\b/;

const DENSE_BAC_PHAI_CHARTS = [
  {
    label: '1995-05-14 09:30 male',
    year: 1995,
    month: 5,
    day: 14,
    hour: 9,
    minute: 30,
    gender: 'male' as const,
    birthLocation: 'Hà Nội',
    currentLocation: 'Đà Nẵng',
  },
  {
    label: '1988-02-19 22:30 female',
    year: 1988,
    month: 2,
    day: 19,
    hour: 22,
    minute: 30,
    gender: 'female' as const,
    birthLocation: 'TP. Hồ Chí Minh',
    currentLocation: 'Hà Nội',
  },
  {
    label: '2001-11-05 03:15 male',
    year: 2001,
    month: 11,
    day: 5,
    hour: 3,
    minute: 15,
    gender: 'male' as const,
    birthLocation: 'Đà Nẵng',
    currentLocation: 'TP. Hồ Chí Minh',
  },
] as const;

function makeBundleBody(
  overrides: Record<string, unknown> = {},
  topLevelOverrides: Record<string, unknown> = {},
) {
  return {
    birthInput: {
      name: 'Nguyễn Kiểm Thử Gen7',
      gender: 'male',
      year: 1995,
      month: 5,
      day: 14,
      hour: 9,
      minute: 30,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: 'Hà Nội',
      currentLocation: 'Hà Nội',
      activeSilo: 'bac-phai-phi-tinh',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME',
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
      careerCategory: 'general',
      ...overrides,
    },
    inquiryNowMs: FIXED_INQUIRY_MS,
    ...topLevelOverrides,
  };
}

async function postChartBundle(body: Record<string, unknown>) {
  resetRateLimitStore();
  const res = await handleChartBundleRequest(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
  expect(res.status).toBe(200);
  const rawText = await res.text();
  return {
    bytes: Buffer.byteLength(rawText, 'utf8'),
    json: JSON.parse(rawText) as Record<string, any>,
  };
}

describe('Gen-7 Mission A: Bắc Phái Wire Diet (<= 240 KB), CR #23 Unknown-Hour Bazi Strip & Security H1 sec5Items Guard', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('keeps default bac-phai-phi-tinh wire JSON strictly <= 240,000 B on dense charts while omitting phiCungMatrix & outboundPhiTinhByBranch and preserving incomingPhiTinh', async () => {
    const sizes: Record<string, number> = {};

    for (const chart of DENSE_BAC_PHAI_CHARTS) {
      const { bytes, json } = await postChartBundle(
        makeBundleBody({
          year: chart.year,
          month: chart.month,
          day: chart.day,
          hour: chart.hour,
          minute: chart.minute,
          gender: chart.gender,
          birthLocation: chart.birthLocation,
          currentLocation: chart.currentLocation,
          activeSilo: 'bac-phai-phi-tinh',
        }),
      );
      sizes[chart.label] = bytes;

      const breakdown = Object.entries(json)
        .map(([k, v]) => `${k}:${Buffer.byteLength(JSON.stringify(v), 'utf8')}`)
        .sort((a, b) => Number(b.split(':')[1]) - Number(a.split(':')[1]))
        .slice(0, 6)
        .join(', ');

      expect(
        bytes,
        `${chart.label} bytes=${bytes} > ${BAC_PHAI_WIRE_BUDGET_BYTES} [${breakdown}]`,
      ).toBeLessThanOrEqual(BAC_PHAI_WIRE_BUDGET_BYTES);

      const sheet = json.activeSheet;
      expect(sheet.silo).toBe('bac-phai-phi-tinh');
      expect(sheet.phiCungMatrix, `${chart.label} phiCungMatrix omitted by default`).toBeUndefined();
      expect(
        sheet.outboundPhiTinhByBranch,
        `${chart.label} outboundPhiTinhByBranch omitted by default`,
      ).toBeUndefined();

      // incomingPhiTinh is consumed by apps/web/src/ and MUST remain intact on bac-phai-phi-tinh
      expect(Array.isArray(sheet.palacesByBranch)).toBe(true);
      expect(sheet.palacesByBranch).toHaveLength(12);
      const totalIncoming = sheet.palacesByBranch.reduce(
        (sum: number, p: { incomingPhiTinh?: unknown[] }) => sum + (p.incomingPhiTinh?.length ?? 0),
        0,
      );
      expect(totalIncoming, `${chart.label} incomingPhiTinh preserved`).toBeGreaterThan(0);
    }

    console.info('[gen7-bacphai-diet] default wire sizes (bytes):', sizes);
  });

  it('restores BOTH phiCungMatrix and outboundPhiTinhByBranch intact when includeXray === true', async () => {
    for (const chart of DENSE_BAC_PHAI_CHARTS) {
      const { json } = await postChartBundle(
        makeBundleBody(
          {
            year: chart.year,
            month: chart.month,
            day: chart.day,
            hour: chart.hour,
            minute: chart.minute,
            gender: chart.gender,
            birthLocation: chart.birthLocation,
            currentLocation: chart.currentLocation,
            activeSilo: 'bac-phai-phi-tinh',
          },
          { includeXray: true },
        ),
      );

      const sheet = json.activeSheet;
      expect(sheet.silo).toBe('bac-phai-phi-tinh');
      expect(Array.isArray(sheet.phiCungMatrix), `${chart.label} phiCungMatrix restored`).toBe(true);
      expect(sheet.phiCungMatrix).toHaveLength(12);
      expect(
        Array.isArray(sheet.outboundPhiTinhByBranch),
        `${chart.label} outboundPhiTinhByBranch restored`,
      ).toBe(true);
      expect(sheet.outboundPhiTinhByBranch).toHaveLength(12);
      const totalOutbound = sheet.outboundPhiTinhByBranch.reduce(
        (sum: number, bucket: unknown[]) => sum + (Array.isArray(bucket) ? bucket.length : 0),
        0,
      );
      expect(totalOutbound, `${chart.label} outboundPhiTinhByBranch populated`).toBeGreaterThan(0);
    }
  });

  it('CR #23: buildSolverSafeInvariantBazi strips strengthClass, dayMasterScoreBps, phuUcDungThan, dungThanSynthesis & strengthBreakdown while keeping Rust serde indices >= 0, and unknown-hour solver emits zero strength/dungThan leaks', async () => {
    const kbRuleMap = getKbRuleMap();

    // 1. Direct unit check on buildSolverSafeInvariantBazi across charts with known-hour THAN_VUONG / THAN_NHUOC
    const seenKnownStrengths = new Set<string>();
    for (const chart of DENSE_BAC_PHAI_CHARTS) {
      const temporal = normalizeBirthTemporal({
        year: chart.year,
        month: chart.month,
        day: chart.day,
        hour: chart.hour,
        minute: chart.minute,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        location: chart.birthLocation,
      });
      const compiled = compileChartIR({ temporal, gender: chart.gender, targetYear: 2026 });
      seenKnownStrengths.add(compiled.bazi.strengthClass);

      const projected = projectInvariantThreePillarBazi(compiled.bazi);
      const solverSafe = buildSolverSafeInvariantBazi(projected);

      expect(solverSafe.dayMasterScoreBps).toBe(0);
      expect(solverSafe.strengthClass).toBe('CAN_BANG');
      expect(solverSafe.phuUcDungThan.dungThanElementVi).toBe('');
      expect(solverSafe.phuUcDungThan.hyThanElementVi).toBe('');
      expect(solverSafe.phuUcDungThan.kyThanElementsVi).toEqual([]);
      expect(solverSafe.phuUcDungThan.summaryVi).toBe('');
      expect(solverSafe.dungThanSynthesis.dungThanElementVi).toBe('');
      expect(solverSafe.dungThanSynthesis.hyThanElementVi).toBe('');
      expect(solverSafe.dungThanSynthesis.nhanThanElementVi).toBe('');
      expect(solverSafe.dungThanSynthesis.kyThanElementsVi).toEqual([]);
      expect(solverSafe.dungThanSynthesis.benhDuocSummaryVi).toBe('');
      expect(solverSafe.strengthBreakdown.effectiveDayMasterScoreBps).toBe(0);
      expect(solverSafe.strengthBreakdown.supportScoreBps).toBe(0);
      expect(solverSafe.strengthBreakdown.tietHaoKhacScoreBps).toBe(0);
      expect(solverSafe.strengthBreakdown.rootedPositions).toEqual([]);
      expect(solverSafe.strengthBreakdown.specialPattern).toBe('NONE');

      // Rust serde unsigned indices >= 0
      expect(solverSafe.hourPillar.pillar.stemIndex).toBeGreaterThanOrEqual(0);
      expect(solverSafe.hourPillar.pillar.branchIndex).toBeGreaterThanOrEqual(0);
      expect(solverSafe.hourPillar.tuanKhongBranches[0]).toBeGreaterThanOrEqual(0);
      expect(solverSafe.hourPillar.tuanKhongBranches[1]).toBeGreaterThanOrEqual(0);
    }
    expect(seenKnownStrengths.size).toBeGreaterThanOrEqual(1);

    // 2. End-to-end unknown-hour bundle with includeXray: true across dense dates & dummy hours
    const unknownDates = [
      ...DENSE_BAC_PHAI_CHARTS,
      {
        label: '1994-04-18 male',
        year: 1994,
        month: 4,
        day: 18,
        hour: 9,
        minute: 30,
        gender: 'male' as const,
        birthLocation: 'Hải Phòng',
        currentLocation: 'Hà Nội',
      },
    ];

    for (const chart of unknownDates) {
      const h3 = await postChartBundle(
        makeBundleBody(
          {
            year: chart.year,
            month: chart.month,
            day: chart.day,
            hour: 3,
            minute: 15,
            gender: chart.gender,
            birthLocation: chart.birthLocation,
            currentLocation: chart.currentLocation,
            activeSilo: 'bac-phai-phi-tinh',
            birthTimeMode: 'UNKNOWN',
            hourCertaintyMode: 'UNKNOWN',
            hospitalVerifiedHour: false,
          },
          { includeXray: true, rectStatus: 'INVARIANT_INTERSECTION', rectAnswers: [] },
        ),
      );
      const h19 = await postChartBundle(
        makeBundleBody(
          {
            year: chart.year,
            month: chart.month,
            day: chart.day,
            hour: 19,
            minute: 45,
            gender: chart.gender,
            birthLocation: chart.birthLocation,
            currentLocation: chart.currentLocation,
            activeSilo: 'bac-phai-phi-tinh',
            birthTimeMode: 'UNKNOWN',
            hourCertaintyMode: 'UNKNOWN',
            hospitalVerifiedHour: false,
          },
          { includeXray: true, rectStatus: 'INVARIANT_INTERSECTION', rectAnswers: [] },
        ),
      );

      // Bit-exact dummy-hour invariance
      expect(JSON.stringify(h3.json), `${chart.label} dummy-hour invariance`).toBe(
        JSON.stringify(h19.json),
      );

      const bundle = h3.json;
      expect(bundle.bazi.strengthClass).toBeNull();
      expect(bundle.bazi.dayMasterScoreBps).toBeNull();
      expect(bundle.bazi.phuUcDungThan).toBeUndefined();
      expect(bundle.bazi.dungThanSynthesis).toBeUndefined();
      expect(bundle.bazi.strengthBreakdown).toBeUndefined();

      // Inspect every solver-produced provenance chip: ZERO strength/dungThan/pattern leaks
      const chips = (bundle.allProvenanceChips ?? []) as Array<{
        nodeId: string;
        silo: string;
        claimVi: string;
        actionableAdviceVi?: string;
        premisesSummaryVi: string;
      }>;
      for (const chip of chips) {
        const text = `${chip.claimVi} ${chip.actionableAdviceVi ?? ''} ${chip.premisesSummaryVi}`;
        expect(
          text,
          `${chart.label} chip ${chip.nodeId} leaked Thân Vượng/Thân Nhược`,
        ).not.toMatch(/Thân\s*Vượng|Thân\s*Nhược/i);
        expect(
          text,
          `${chart.label} chip ${chip.nodeId} leaked Dụng Thần Phù Ức`,
        ).not.toMatch(/Dụng\s*Thần\s*Phù\s*Ức/i);
        expect(
          chip.premisesSummaryVi,
          `${chart.label} chip ${chip.nodeId} leaked strength premise`,
        ).not.toMatch(/bazi:(?:strength|dung_than|special_pattern):/i);

        const rawId = chip.nodeId.replace(/^KBR-/, 'VM-');
        const kbRule = kbRuleMap.get(rawId);
        if (kbRule) {
          const serializedWhen = JSON.stringify(kbRule.when);
          expect(
            serializedWhen,
            `${chart.label} chip ${chip.nodeId} came from hour-dependent bazi strength rule`,
          ).not.toMatch(/bazi_strength_is|bazi_dung_than_is|bazi_special_pattern_is/);
        }
      }

      // Also inspect every non-baseline item in domainSections
      const sections = (bundle.domainSections ?? []) as Array<{
        id: string;
        items: Array<{ nodeId: string; claimVi: string; actionableAdviceVi?: string }>;
      }>;
      for (const sec of sections) {
        for (const item of sec.items) {
          if (item.nodeId === 'CORE-BAZI-DIEUHAU') {
            // Baseline disclaimer chip may state that Phù Ức is undetermined, never Thân Vượng/Nhược
            expect(item.claimVi).not.toMatch(/Thân\s*Vượng|Thân\s*Nhược/i);
            continue;
          }
          expect(
            `${item.claimVi} ${item.actionableAdviceVi ?? ''}`,
            `${chart.label} sec ${sec.id} item ${item.nodeId} leaked strength/dungThan`,
          ).not.toMatch(/Thân\s*Vượng|Thân\s*Nhược|Dụng\s*Thần\s*Phù\s*Ức/i);
        }
      }
    }
  });

  it('Security H1: sec5Items (co-dia-dieu-hau) filters out ALL Ziwei/non-Bazi tat_ach organ/pathology rules while keeping Bazi dieuHau wellness balance chips across all 3 silos', async () => {
    const silos = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const;

    for (const silo of silos) {
      for (const chart of DENSE_BAC_PHAI_CHARTS) {
        const res = computeServerChartBundle({
          birthInput: {
            id: `h1-${silo}-${chart.label}`,
            fullName: 'Nguyễn Kiểm Thử H1',
            gender: chart.gender,
            year: chart.year,
            month: chart.month,
            day: chart.day,
            hour: chart.hour,
            minute: chart.minute,
            calendarMode: 'VN_HISTORICAL',
            leapMonthPolicy: 'keep',
            lateZiPolicy: 'next-day',
            timeMode: 'civil',
            birthLocation: chart.birthLocation,
            currentLocation: chart.currentLocation,
            activeSilo: silo,
            targetYear: 2026,
            hourCertaintyMode: 'EXACT_TIME',
            birthTimeWindow: 'SANG',
            hospitalVerifiedHour: true,
            lockedShichenBranch: null,
            careerCategory: 'general',
          },
          customCoinLines: null,
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: null,
          includeXray: true,
          includeAltSilos: false,
        });

        expect(res.ok, `${silo}/${chart.label}`).toBe(true);
        if (!res.ok) continue;

        const sections = res.bundle.domainSections as Array<{
          id: string;
          items: Array<{
            nodeId: string;
            silo: string;
            domain?: string;
            badgeText: string;
            claimVi: string;
            actionableAdviceVi?: string;
            classicalSource: string;
          }>;
        }>;
        const sec5 = sections.find((s) => s.id === 'co-dia-dieu-hau');
        expect(sec5, `${silo}/${chart.label} sec5 exists`).toBeDefined();
        expect(sec5!.items.length, `${silo}/${chart.label} sec5 has Bazi dieuHau chips`).toBeGreaterThanOrEqual(1);
        expect(
          sec5!.items.some((it) => it.nodeId === 'CORE-BAZI-DIEUHAU' && it.silo === 'bazi'),
          `${silo}/${chart.label} keeps CORE-BAZI-DIEUHAU`,
        ).toBe(true);

        for (const item of sec5!.items) {
          expect(
            item.silo,
            `${silo}/${chart.label} sec5 item ${item.nodeId} must be bazi only (got ${item.silo})`,
          ).toBe('bazi');
          const combined = `${item.badgeText} ${item.claimVi} ${item.actionableAdviceVi ?? ''} ${item.classicalSource}`;
          expect(
            combined,
            `${silo}/${chart.label} sec5 item ${item.nodeId} leaked organ/pathology term`,
          ).not.toMatch(FORBIDDEN_ORGAN_PATHOLOGY_RE);
          expect(
            item.classicalSource,
            `${silo}/${chart.label} sec5 item ${item.nodeId} leaked II.11.*`,
          ).not.toMatch(FORBIDDEN_II11_RE);
        }
      }
    }
  });
});
