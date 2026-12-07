import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeBirthTemporal } from '@sovana/geo-time';
import { castBaziChart, compileChartIR } from '@sovana/kernel';
import { evaluateRulesDAG, type RuleIR } from '@sovana/solver';
import { describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle';
import { ensureServerDataReady } from '../../api/_lib/data';
import type { ValidatedBirthInput } from '../../api/_lib/validation';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(import.meta.url);
const DEMO_FIXTURE_PATH = resolve(__dirname, 'fixtures/demo-profile.json');
const KB_JSON_PATH = resolve(__dirname, '../../kb/vanmenh_rules.json');
const LUNAR_JS_PATH = resolve(__dirname, '../../../node_modules/lunar-javascript');
const HAS_LUNAR_JS = existsSync(LUNAR_JS_PATH);

const HAN_STEM_TO_VI: Record<string, string> = {
  甲: 'Giáp',
  乙: 'Ất',
  丙: 'Bính',
  丁: 'Đinh',
  戊: 'Mậu',
  己: 'Kỷ',
  庚: 'Canh',
  辛: 'Tân',
  壬: 'Nhâm',
  癸: 'Quý',
};

const HAN_BRANCH_TO_VI: Record<string, string> = {
  子: 'Tý',
  丑: 'Sửu',
  寅: 'Dần',
  卯: 'Mão',
  辰: 'Thìn',
  巳: 'Tỵ',
  午: 'Ngọ',
  未: 'Mùi',
  申: 'Thân',
  酉: 'Dậu',
  戌: 'Tuất',
  亥: 'Hợi',
};

function hanGanZhiToVi(gz: string): string {
  const s = HAN_STEM_TO_VI[gz[0] ?? ''] ?? gz[0];
  const b = HAN_BRANCH_TO_VI[gz[1] ?? ''] ?? gz[1];
  return `${s} ${b}`;
}

interface DemoFixture {
  input: {
    gender: 'male' | 'female';
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    location: string;
    calendarMode: 'VN_HISTORICAL' | 'VN_UTC7' | 'CN_UTC8';
    leapMonthPolicy: 'keep' | 'split-15' | 'next-month' | 'prev-month';
    targetYear: number;
  };
  bazi: {
    fourPillars: string[];
    dayMasterStemVi: string;
    dayMasterElementVi: string;
    strengthClass: string;
    taiYuan: string;
    mingGong: string;
    diShi: string[];
    daiVanStartAgeYears: number;
    daiVanStartSolarYear: number;
    first3DaiVan: Array<{
      pillar: string;
      startAge: number;
      endAge: number;
      startYear: number;
      endYear: number;
    }>;
    phuUcDungThanElementVi: string;
    phuUcHyThanElementVi: string;
  };
}

describe('Bát Tự & Knowledge Base Differential Suite', () => {
  const demoFixture = JSON.parse(readFileSync(DEMO_FIXTURE_PATH, 'utf8')) as DemoFixture;

  it('matches demo-profile.json Bát Tự fixture (Đại Vận 4–13, Phù Ức Mộc/Hỏa, 12 Trường Sinh, Thai Nguyên, Mệnh Cung, Thần Sát)', () => {
    const temporal = normalizeBirthTemporal({
      year: demoFixture.input.year,
      month: demoFixture.input.month,
      day: demoFixture.input.day,
      hour: demoFixture.input.hour,
      minute: demoFixture.input.minute,
      location: demoFixture.input.location,
      calendarMode: demoFixture.input.calendarMode,
      leapMonthPolicy: demoFixture.input.leapMonthPolicy,
    });
    const bazi = castBaziChart(temporal, demoFixture.input.gender);

    expect([
      bazi.yearPillar.pillar.labelVi,
      bazi.monthPillar.pillar.labelVi,
      bazi.dayPillar.pillar.labelVi,
      bazi.hourPillar.pillar.labelVi,
    ]).toEqual(demoFixture.bazi.fourPillars);

    expect(bazi.dayMasterStemVi).toBe(demoFixture.bazi.dayMasterStemVi);
    expect(bazi.dayMasterElementVi).toBe(demoFixture.bazi.dayMasterElementVi);
    expect(bazi.strengthClass).toBe(demoFixture.bazi.strengthClass);
    expect(bazi.taiYuan.labelVi).toBe(demoFixture.bazi.taiYuan);
    expect(bazi.mingGong.labelVi).toBe(demoFixture.bazi.mingGong);
    expect([
      bazi.yearPillar.trangSinhVi,
      bazi.monthPillar.trangSinhVi,
      bazi.dayPillar.trangSinhVi,
      bazi.hourPillar.trangSinhVi,
    ]).toEqual(demoFixture.bazi.diShi);

    expect(bazi.daiVanStartAgeYears).toBe(demoFixture.bazi.daiVanStartAgeYears);
    expect(bazi.daiVanStartDetail.startSolarYear).toBe(demoFixture.bazi.daiVanStartSolarYear);
    expect(
      bazi.daiVan.slice(0, 3).map((dv) => ({
        pillar: dv.pillar.labelVi,
        startAge: dv.startAge,
        endAge: dv.endAge,
        startYear: dv.startYear,
        endYear: dv.endYear,
      })),
    ).toEqual(demoFixture.bazi.first3DaiVan);

    expect(bazi.phuUcDungThan.dungThanElementVi).toBe(demoFixture.bazi.phuUcDungThanElementVi);
    expect(bazi.phuUcDungThan.hyThanElementVi).toBe(demoFixture.bazi.phuUcHyThanElementVi);

    const tsNames = bazi.thanSat.map((x) => x.nameVi);
    expect(tsNames).toContain('Khôi Cương');
    expect(tsNames).toContain('Học Đường');
  });

  it.runIf(HAS_LUNAR_JS)(
    'matches live lunar-javascript across 4 Bát Tự reference profiles (4 pillars, Đại Vận start age/year/pillars, Thai Nguyên, Mệnh Cung)',
    () => {
      const { Solar } = require(LUNAR_JS_PATH) as {
        Solar: {
          fromYmdHms: (
            y: number,
            m: number,
            d: number,
            h: number,
            min: number,
            s: number,
          ) => {
            getLunar: () => {
              getEightChar: () => {
                setSect: (s: number) => void;
                getYear: () => string;
                getMonth: () => string;
                getDay: () => string;
                getTime: () => string;
                getTaiYuan: () => string;
                getMingGong: () => string;
                getYun: (
                  gender: number,
                  sect: number,
                ) => {
                  getStartSolar: () => { getYear: () => number; toYmd: () => string };
                  getDaYun: () => Array<{
                    getStartAge: () => number;
                    getEndAge: () => number;
                    getStartYear: () => number;
                    getEndYear: () => number;
                    getGanZhi: () => string;
                  }>;
                };
              };
            };
          };
        };
      };

      const cases = [
        { year: 2006, month: 8, day: 31, hour: 1, minute: 45, location: 'Thái Bình', gender: 'male' as const },
        { year: 1989, month: 11, day: 5, hour: 12, minute: 0, location: 'Hà Nội', gender: 'male' as const },
        { year: 1990, month: 12, day: 25, hour: 12, minute: 0, location: 'Hà Nội', gender: 'male' as const },
        { year: 1985, month: 4, day: 16, hour: 10, minute: 0, location: 'Thừa Thiên Huế', gender: 'female' as const },
      ];

      for (const c of cases) {
        const temporal = normalizeBirthTemporal({
          year: c.year,
          month: c.month,
          day: c.day,
          hour: c.hour,
          minute: c.minute,
          location: c.location,
        });
        const bazi = castBaziChart(temporal, c.gender);

        const ec = Solar.fromYmdHms(c.year, c.month, c.day, c.hour, c.minute, 0)
          .getLunar()
          .getEightChar();
        ec.setSect(2);
        const yun = ec.getYun(c.gender === 'male' ? 1 : 0, 2);
        const daYun1 = yun.getDaYun()[1]!;

        expect(bazi.yearPillar.pillar.labelVi).toBe(hanGanZhiToVi(ec.getYear()));
        expect(bazi.monthPillar.pillar.labelVi).toBe(hanGanZhiToVi(ec.getMonth()));
        expect(bazi.dayPillar.pillar.labelVi).toBe(hanGanZhiToVi(ec.getDay()));
        expect(bazi.hourPillar.pillar.labelVi).toBe(hanGanZhiToVi(ec.getTime()));
        expect(bazi.taiYuan.labelVi).toBe(hanGanZhiToVi(ec.getTaiYuan()));
        expect(bazi.mingGong.labelVi).toBe(hanGanZhiToVi(ec.getMingGong()));

        expect(bazi.daiVanStartAgeYears).toBe(daYun1.getStartAge());
        expect(bazi.daiVanStartDetail.startSolarYear).toBe(daYun1.getStartYear());
        expect(bazi.daiVan[0]!.startAge).toBe(daYun1.getStartAge());
        expect(bazi.daiVan[0]!.endAge).toBe(daYun1.getEndAge());
        expect(bazi.daiVan[0]!.startYear).toBe(daYun1.getStartYear());
        expect(bazi.daiVan[0]!.endYear).toBe(daYun1.getEndYear());
        expect(bazi.daiVan[0]!.pillar.labelVi).toBe(hanGanZhiToVi(daYun1.getGanZhi()));
      }
    },
  );

  it('activates VM-CT rules for Đắc stars on demo profile, leaks zero foreign scripts across 1,500+ KB rules, covers all 12 domains with 100% calibrated rarity, and filters inactive silo in domainSections', async () => {
    const kbRules = JSON.parse(readFileSync(KB_JSON_PATH, 'utf8')) as Array<
      RuleIR & {
        hanViet?: string;
        literalMeaningVi?: string;
        rarityPct?: number;
        frequencyBps?: number;
      }
    >;
    expect(kbRules.length).toBeGreaterThanOrEqual(1500);

    const domainsPresent = new Set(kbRules.map((r) => r.domain));
    for (const dom of [
      'menh',
      'quan',
      'tai',
      'phu_the',
      'tat_ach',
      'phuc',
      'dien',
      'thien_di',
      'huynh_de',
      'tu_tuc',
      'no_boc',
      'phu_mau',
    ]) {
      expect(domainsPresent.has(dom), `Missing KB domain ${dom}`).toBe(true);
    }

    const FOREIGN_SCRIPT_RE =
      /[\u4e00-\u9fff\u3400-\u4dbf\uac00-\ud7af\u1100-\u11ff\u3040-\u30ff\u0400-\u04ff]/u;
    for (const r of kbRules) {
      expect(typeof r.rarityPct, `Missing rarityPct on ${r.id}`).toBe('number');
      expect(Number.isInteger(r.frequencyBps), `Missing integer frequencyBps on ${r.id}`).toBe(true);
      for (const field of [r.claimVi, r.actionableAdviceVi, r.literalMeaningVi, r.hanViet]) {
        if (typeof field === 'string') {
          expect(
            FOREIGN_SCRIPT_RE.test(field),
            `Foreign-script character leak in rule ${r.id}: ${field}`,
          ).toBe(false);
        }
      }
    }

    const temporal = normalizeBirthTemporal({
      year: demoFixture.input.year,
      month: demoFixture.input.month,
      day: demoFixture.input.day,
      hour: demoFixture.input.hour,
      minute: demoFixture.input.minute,
      location: demoFixture.input.location,
      calendarMode: demoFixture.input.calendarMode,
      leapMonthPolicy: demoFixture.input.leapMonthPolicy,
    });
    const chart = compileChartIR({
      temporal,
      gender: demoFixture.input.gender,
      targetYear: demoFixture.input.targetYear,
    });
    const report = evaluateRulesDAG(chart, kbRules);

    const matchedCt = report.nodes.filter((n) => n.nodeId.startsWith('VM-CT-'));
    // Mệnh has Liêm Trinh (Đắc) + Thất Sát (Đắc), Phu Thê has Thiên Tướng (Đắc)
    expect(matchedCt.some((n) => n.domain === 'menh' && n.matchedFacts.some((f) => f.includes('Liêm Trinh')))).toBe(true);
    expect(matchedCt.some((n) => n.domain === 'menh' && n.matchedFacts.some((f) => f.includes('Thất Sát')))).toBe(true);
    expect(matchedCt.some((n) => n.domain === 'phu_the' && n.matchedFacts.some((f) => f.includes('Thiên Tướng')))).toBe(true);

    // Check activeSilo filtering via computeServerChartBundle
    await ensureServerDataReady();

    const demoProfile: ValidatedBirthInput = {
      id: 'demo-diff',
      fullName: 'Nguyễn Thanh Thế',
      gender: 'male',
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      birthLocation: 'Thái Bình',
      currentLocation: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
      careerCategory: 'finance_business',
    };

    const res = computeServerChartBundle({
      birthInput: demoProfile,
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 10, 25, 3, 15, 0),
      rectAnswers: [],
      rectStatus: null,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) throw new Error(res.message);
    const bundle = res.bundle as {
      domainSections: Array<{ items: Array<{ silo: string }> }>;
      conflicts: Array<{ kind: string }>;
    };
    const domainSilos = new Set(bundle.domainSections.flatMap((sec) => sec.items.map((item) => item.silo)));
    expect(domainSilos.has('toan-thu')).toBe(false);
    // CROSS_SILO conflicts remain preserved for ScholarlyXRayDrawer
    expect(bundle.conflicts.some((c) => c.kind === 'CROSS_SILO')).toBe(true);

    // Symmetric check: activeSilo: 'toan-thu' excludes 'nam-phai' from domainSections while preserving CROSS_SILO conflicts
    const ttRes = computeServerChartBundle({
      birthInput: { ...demoProfile, activeSilo: 'toan-thu' },
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 10, 25, 3, 15, 0),
      rectAnswers: [],
      rectStatus: null,
    });
    expect(ttRes.ok).toBe(true);
    if (!ttRes.ok) throw new Error(ttRes.message);
    const ttBundle = ttRes.bundle as {
      domainSections: Array<{ items: Array<{ silo: string }> }>;
      conflicts: Array<{ kind: string }>;
    };
    const ttDomainSilos = new Set(ttBundle.domainSections.flatMap((sec) => sec.items.map((item) => item.silo)));
    expect(ttDomainSilos.has('nam-phai')).toBe(false);
    expect(ttDomainSilos.has('toan-thu')).toBe(true);
    expect(ttBundle.conflicts.some((c) => c.kind === 'CROSS_SILO')).toBe(true);
  });

  it('maintains disjoint {dungThan, hyThan} and kyThanElementsVi across 1950–2024 sweep and Challenger THONG_QUAN cases', () => {
    const edgeCases = [
      { year: 1951, month: 9, day: 23, hour: 16, minute: 30, gender: 'male' as const },
      { year: 1953, month: 1, day: 13, hour: 10, minute: 30, gender: 'female' as const },
      { year: 1955, month: 7, day: 18, hour: 18, minute: 30, gender: 'male' as const },
      { year: 1961, month: 5, day: 27, hour: 22, minute: 30, gender: 'male' as const },
      { year: 1962, month: 7, day: 13, hour: 1, minute: 30, gender: 'male' as const },
    ];
    for (const c of edgeCases) {
      const t = normalizeBirthTemporal({
        year: c.year,
        month: c.month,
        day: c.day,
        hour: c.hour,
        minute: c.minute,
        location: 'Hà Nội',
      });
      const bazi = castBaziChart(t, c.gender);
      const { dungThanElementVi, hyThanElementVi, kyThanElementsVi } = bazi.phuUcDungThan;
      expect(dungThanElementVi).not.toBe(hyThanElementVi);
      expect(kyThanElementsVi).not.toContain(dungThanElementVi);
      expect(kyThanElementsVi).not.toContain(hyThanElementVi);
    }

    for (let y = 1950; y <= 2024; y++) {
      for (let i = 0; i < 6; i++) {
        const m = ((i * 2 + y) % 12) + 1;
        const d = ((i * 5 + y * 3) % 28) + 1;
        const h = (i * 4 + y) % 24;
        const gender = (y + i) % 2 === 0 ? ('male' as const) : ('female' as const);
        const t = normalizeBirthTemporal({
          year: y,
          month: m,
          day: d,
          hour: h,
          minute: 30,
          location: 'Hà Nội',
        });
        const bazi = castBaziChart(t, gender);
        const { dungThanElementVi, hyThanElementVi, kyThanElementsVi } = bazi.phuUcDungThan;
        expect(dungThanElementVi).not.toBe(hyThanElementVi);
        expect(kyThanElementsVi).not.toContain(dungThanElementVi);
        expect(kyThanElementsVi).not.toContain(hyThanElementVi);
      }
    }
  });
});
