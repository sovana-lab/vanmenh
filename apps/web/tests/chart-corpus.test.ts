import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizeBirthTemporal } from '@sovana/geo-time';
import { compileChartIR } from '@sovana/kernel';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  computeFullWebBundle,
  ensureSovanaBrowserData,
  preloadRectificationBank,
  preloadVanmenhKb,
} from '../src/lib/engineBridge';
import { STAR_ELEMENT_MAP, getStarElement } from '../src/lib/starMetadata';
import { DEMO_PRESETS, type BirthProfileState } from '../src/lib/urlState';

const REGIONS = [
  'Hà Nội',
  'Thừa Thiên Huế',
  'Đà Nẵng',
  'Sài Gòn',
  'Cần Thơ',
  'Hải Phòng',
] as const;

const SHICHEN_HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22] as const;
const SIBLING_SOVANA_DIR = resolve(__dirname, '../../../..', 'sovana');
const HAS_SIBLING_PYTHON_ENGINE = existsSync(resolve(SIBLING_SOVANA_DIR, 'pyproject.toml'));

function makeProfile(
  id: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  gender: 'male' | 'female',
  location: string,
  activeSilo: 'nam-phai' | 'toan-thu' = 'nam-phai',
): BirthProfileState {
  const base = DEMO_PRESETS[0]!.profile;
  return {
    ...base,
    id,
    fullName: `Hồ Sơ ${id}`,
    gender,
    year,
    month,
    day,
    hour,
    minute,
    birthLocation: location,
    currentLocation: '',
    calendarMode: 'VN_UTC7',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    activeSilo,
    targetYear: new Date().getFullYear(),
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech',
  };
}

function buildCorpus200(): BirthProfileState[] {
  const corpus: BirthProfileState[] = [];
  const base = DEMO_PRESETS[0]!.profile;

  for (let i = 0; i < 160; i++) {
    const year = 1920 + ((i * 7) % 96);
    const month = 1 + ((i * 5) % 12);
    const day = 1 + ((i * 11) % 28);
    const hour = SHICHEN_HOURS[i % 12]!;
    const minute = (i * 13) % 60;
    const gender: 'male' | 'female' = i % 2 === 0 ? 'male' : 'female';
    const location = REGIONS[i % REGIONS.length]!;
    corpus.push(makeProfile(`strat-${i + 1}`, year, month, day, hour, minute, gender, location));
  }

  let vcdFound = 0;
  for (let k = 0; k < 600 && vcdFound < 40; k++) {
    const year = 1950 + ((k * 3) % 66);
    const month = 1 + ((k * 7) % 12);
    const day = 1 + ((k * 9) % 28);
    const hour = SHICHEN_HOURS[(k * 5) % 12]!;
    const gender: 'male' | 'female' = k % 2 === 0 ? 'male' : 'female';
    const location = REGIONS[(k + 2) % REGIONS.length]!;
    const temporal = normalizeBirthTemporal({
      year,
      month,
      day,
      hour,
      minute: 30,
      second: 0,
      location,
      calendarMode: 'VN_UTC7',
    });
    const chart = compileChartIR({ temporal, gender, targetYear: base.targetYear });
    if (chart.ziweiNamPhai.palaces[chart.ziweiNamPhai.menhBranch]!.voChinhDieu) {
      vcdFound++;
      corpus.push(
        makeProfile(`vcd-${vcdFound}`, year, month, day, hour, 30, gender, location),
      );
    }
  }

  return corpus;
}

describe('200-Chart Corpus Verification — 105 Placed Stars, Vô Chính Diệu, Transit & Cross-Runtime Parity', () => {
  beforeAll(async () => {
    await ensureSovanaBrowserData();
    await Promise.all([preloadVanmenhKb(), preloadRectificationBank()]);
  });

  it('maps all 105 placed Nam Phái stars + 4 Tứ Hóa (109 entries) in STAR_ELEMENT_MAP', () => {
    expect(Object.keys(STAR_ELEMENT_MAP)).toHaveLength(109);

    const temporal = normalizeBirthTemporal({
      year: 1990,
      month: 5,
      day: 15,
      hour: 10,
      minute: 30,
      second: 0,
      location: 'Hà Nội',
      calendarMode: 'VN_UTC7',
    });
    const chart = compileChartIR({ temporal, gender: 'male', targetYear: new Date().getFullYear() });
    const placedNames = new Set<string>();
    for (const p of chart.ziweiNamPhai.palaces) {
      for (const s of p.majorStars) placedNames.add(s.name);
      for (const s of p.minorStars) placedNames.add(s.name);
    }
    for (const name of placedNames) {
      expect(STAR_ELEMENT_MAP[name], `Missing element mapping for placed star: ${name}`).toBeDefined();
      expect(getStarElement(name, 0)).toBe(STAR_ELEMENT_MAP[name]);
    }
  });

  it('verifies 200 stratified charts (>= 35 Mệnh Vô Chính Diệu), 105 stars, Lưu Động Tinh, Nguyệt Hạn & 100% deep personalized readings', () => {
    const corpus = buildCorpus200();
    expect(corpus).toHaveLength(200);

    const fixedInquiryMs = Date.UTC(2026, 10, 25, 3, 15, 0);
    let vcdCount = 0;

    for (const profile of corpus) {
      const temporal = normalizeBirthTemporal({
        year: profile.year,
        month: profile.month,
        day: profile.day,
        hour: profile.hour,
        minute: profile.minute,
        second: 0,
        location: profile.birthLocation,
        calendarMode: profile.calendarMode,
      });
      const rawChart = compileChartIR({
        temporal,
        gender: profile.gender,
        targetYear: profile.targetYear,
      });

      let totalPlaced = 0;
      let majorCount = 0;
      let ringCount = 0;
      let minorCount = 0;
      let sihuaCount = 0;
      for (const p of rawChart.ziweiNamPhai.palaces) {
        majorCount += p.majorStars.length;
        for (const s of p.majorStars) {
          totalPlaced++;
          if (s.sihuaTransform) sihuaCount++;
        }
        for (const s of p.minorStars) {
          totalPlaced++;
          if (s.category === 'ring') ringCount++;
          else minorCount++;
          if (s.sihuaTransform) sihuaCount++;
        }
      }
      expect(majorCount).toBe(14);
      expect(ringCount).toBe(36);
      expect(minorCount).toBe(55);
      expect(totalPlaced).toBe(105);
      expect(sihuaCount).toBe(4);

      const ln = rawChart.ziweiNamPhai.luuNien!;
      expect(ln).not.toBeNull();
      const totalLuuDongTinh = ln.luuDongTinhByBranch.reduce((acc, arr) => acc + arr.length, 0);
      expect(totalLuuDongTinh).toBe(9);
      expect(ln.luuNienSihua).toHaveLength(4);
      expect(ln.nguyetHan).toHaveLength(12);
      expect(new Set(ln.nguyetHan.map((e) => e.lunarMonth)).size).toBe(12);
      expect(new Set(ln.nguyetHan.map((e) => e.branchIndex)).size).toBe(12);

      const bundle = computeFullWebBundle(profile, null, null, fixedInquiryMs);
      expect(bundle.activeSheet.palacesByBranch).toHaveLength(12);
      expect(bundle.domainSections).toHaveLength(7);
      expect(bundle.allProvenanceChips.length).toBeGreaterThanOrEqual(6);

      for (const sec of bundle.domainSections) {
        expect(sec.items.length, `${profile.id} empty section ${sec.id}`).toBeGreaterThanOrEqual(1);
        for (const chip of sec.items) {
          expect(chip.claimVi.length, `${profile.id} short claim in ${chip.nodeId}`).toBeGreaterThanOrEqual(40);
          expect(chip.claimVi).not.toContain('undefined');
          expect(chip.claimVi).not.toContain('NaN');
          expect(chip.classicalSource.trim().length).toBeGreaterThan(0);
        }
      }

      const classicalChips = bundle.allProvenanceChips.filter(
        (c) =>
          Boolean(c.hanziOriginal && c.hanViet) &&
          typeof c.rarityPct === 'number' &&
          c.rarityPct > 0 &&
          c.rarityPct <= 100,
      );
      expect(
        classicalChips.length,
        `${profile.id} missing classical KB chip with hanziOriginal + hanViet + rarityPct`,
      ).toBeGreaterThanOrEqual(1);

      const menhPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch]!;
      const oppPalace = bundle.activeSheet.palacesByBranch[(bundle.activeSheet.menhBranch + 6) % 12]!;
      if (menhPalace.voChinhDieu) {
        vcdCount++;
        expect(menhPalace.majorStars).toHaveLength(0);
        expect(menhPalace.borrowedMajorStars.map((s) => s.name)).toEqual(
          oppPalace.majorStars.map((s) => s.name),
        );

        const expectedTamKhong: string[] = [];
        if (menhPalace.minorStars.some((s) => s.name === 'Thiên Không')) expectedTamKhong.push('Thiên Không');
        if (menhPalace.trietLo) expectedTamKhong.push('Triệt');
        if (menhPalace.tuanTrung) expectedTamKhong.push('Tuần');
        if (menhPalace.minorStars.some((s) => s.name === 'Địa Không')) expectedTamKhong.push('Địa Không');
        expect([...menhPalace.tamKhongTypes].sort()).toEqual(expectedTamKhong.sort());

        const menhText = bundle.domainSections[0]!.items.map((c) => c.claimVi).join(' ');
        expect(menhText).toMatch(/Vô Chính Diệu/i);
        expect(menhText).toMatch(/đối cung/i);
        if (oppPalace.majorStars.length > 0) {
          expect(menhText).toContain(oppPalace.majorStars[0]!.name);
        }
      }
    }

    expect(vcdCount).toBeGreaterThanOrEqual(35);
  });

  it('activates classical Nam Phái pattern rules (VM-CC-065 Tam Không, VM-CC-069 Tứ Linh, VM-CC-071 Phiếm Thủy Đào Hoa)', () => {
    const fixedMs = Date.UTC(2026, 10, 25, 3, 15, 0);

    const pTamKhong = makeProfile('np-pc-01', 1964, 8, 6, 20, 30, 'female', 'Hà Nội');
    const b1 = computeFullWebBundle(pTamKhong, null, null, fixedMs);
    expect(b1.allProvenanceChips.some((c) => c.nodeId === 'VM-CC-065')).toBe(true);

    const pTuLinh = makeProfile('np-pc-05', 1926, 1, 12, 6, 30, 'female', 'Hà Nội');
    const b2 = computeFullWebBundle(pTuLinh, null, null, fixedMs);
    expect(b2.allProvenanceChips.some((c) => c.nodeId === 'VM-CC-069')).toBe(true);

    let matched071 = false;
    for (let i = 0; i < 400 && !matched071; i++) {
      const p = makeProfile(
        `p071-${i}`,
        1960 + (i % 50),
        1 + ((i * 5) % 12),
        1 + ((i * 7) % 28),
        SHICHEN_HOURS[i % 12]!,
        30,
        i % 2 === 0 ? 'male' : 'female',
        'Hà Nội',
      );
      const b = computeFullWebBundle(p, null, null, fixedMs);
      if (b.allProvenanceChips.some((c) => c.nodeId === 'VM-CC-071')) {
        matched071 = true;
      }
    }
    expect(matched071).toBe(true);
  });

  it('isolates real-time divination from birth time while preserving deterministic birth chartSha256', () => {
    const t1 = Date.UTC(2026, 10, 25, 1, 15, 0);
    const t2 = Date.UTC(2026, 10, 25, 11, 45, 0);

    const profA = DEMO_PRESETS[0]!.profile;
    const profB = DEMO_PRESETS[2]!.profile;

    const bundleA1 = computeFullWebBundle(profA, null, null, t1);
    const bundleB1 = computeFullWebBundle(profB, null, null, t1);
    const bundleA2 = computeFullWebBundle(profA, null, null, t2);

    expect(bundleA1.liuyao.inquiryTimeLabelVi).toBe(bundleB1.liuyao.inquiryTimeLabelVi);
    expect(bundleA1.liuyao.primaryNameVi).toBe(bundleB1.liuyao.primaryNameVi);
    expect(bundleA1.liuyao.transformedNameVi).toBe(bundleB1.liuyao.transformedNameVi);
    expect(bundleA1.liuyao.movingLines).toEqual(bundleB1.liuyao.movingLines);

    expect(bundleA1.liuyao.inquiryTimeLabelVi).not.toBe(bundleA2.liuyao.inquiryTimeLabelVi);
    expect(
      bundleA1.liuyao.primaryNameVi !== bundleA2.liuyao.primaryNameVi ||
        bundleA1.liuyao.movingLines.join(',') !== bundleA2.liuyao.movingLines.join(','),
    ).toBe(true);

    expect(bundleA1.chartSha256).toBe(bundleA2.chartSha256);
  });

  it.runIf(HAS_SIBLING_PYTHON_ENGINE)(
    'achieves 0 TS<->Python chartSha256 drift across 200 charts via sovana.kernel',
    () => {
      const corpus = buildCorpus200();
      const fixedMs = Date.UTC(2026, 10, 25, 3, 15, 0);

      const vectors = corpus.map((p) => {
        const bundle = computeFullWebBundle(p, null, null, fixedMs);
        return {
          id: p.id,
          year: p.year,
          month: p.month,
          day: p.day,
          hour: p.hour,
          minute: p.minute,
          location: p.birthLocation,
          calendarMode: p.calendarMode,
          gender: p.gender,
          targetYear: p.targetYear,
          tsSha256: bundle.chartSha256,
          tsShichenBranch: bundle.effectiveShichenBranch,
        };
      });

      const pyScript = `
import json, sys
from sovana.geo_time import normalize_birth_temporal
from sovana.geo_time.canonical import sha256_canonical
from sovana.kernel import compile_chart_ir

rows = json.load(sys.stdin)
mismatches = []
for row in rows:
    t = normalize_birth_temporal(
        year=row["year"],
        month=row["month"],
        day=row["day"],
        hour=row["hour"],
        minute=row["minute"],
        second=0,
        location=row["location"],
        calendar_mode=row["calendarMode"],
    )
    chart = compile_chart_ir(temporal=t, gender=row["gender"], target_year=row["targetYear"])
    py_sha = sha256_canonical(chart)
    if py_sha != row["tsSha256"]:
        mismatches.append({"id": row["id"], "ts": row["tsSha256"], "py": py_sha})
print(json.dumps({"checked": len(rows), "mismatches": mismatches}))
`;

      const stdout = execFileSync('uv', ['run', 'python', '-c', pyScript], {
        cwd: SIBLING_SOVANA_DIR,
        input: JSON.stringify(vectors),
        encoding: 'utf8',
        maxBuffer: 10 * 1024 * 1024,
      });
      const parsed = JSON.parse(stdout.trim()) as { checked: number; mismatches: unknown[] };
      expect(parsed.checked).toBe(200);
      expect(parsed.mismatches).toEqual([]);
    },
  );
});
