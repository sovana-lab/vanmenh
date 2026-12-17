import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { beforeAll, describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const REGIONS = [
  'Hà Nội',
  'Thừa Thiên Huế',
  'Đà Nẵng',
  'Sài Gòn',
  'Cần Thơ',
  'Hải Phòng',
] as const;

const SHICHEN_HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22] as const;
const SIBLING_SOVANA_DIR = resolve(__dirname, '../../..', 'sovana');
// Optional sibling checkout. Compare the same time convention on both sides.
const HAS_SIBLING_PYTHON_ENGINE =
  process.env.VERIFY_SIBLING_SOVANA === '1' && existsSync(resolve(SIBLING_SOVANA_DIR, 'pyproject.toml'));

function makeInput(
  id: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  gender: 'male' | 'female',
  location: string,
  activeSilo: 'nam-phai' | 'toan-thu' = 'nam-phai',
): ValidatedBirthInput {
  return {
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
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech',
  };
}

function buildCorpus200(): ValidatedBirthInput[] {
  const corpus: ValidatedBirthInput[] = [];

  for (let i = 0; i < 160; i++) {
    const year = 1920 + ((i * 7) % 96);
    const month = 1 + ((i * 5) % 12);
    const day = 1 + ((i * 11) % 28);
    const hour = SHICHEN_HOURS[i % 12]!;
    const minute = (i * 13) % 60;
    const gender: 'male' | 'female' = i % 2 === 0 ? 'male' : 'female';
    const location = REGIONS[i % REGIONS.length]!;
    corpus.push(makeInput(`strat-${i + 1}`, year, month, day, hour, minute, gender, location));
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
    const chart = compileChartIR({ temporal, gender, targetYear: 2026 });
    if (chart.ziweiNamPhai.palaces[chart.ziweiNamPhai.menhBranch]!.voChinhDieu) {
      vcdFound++;
      corpus.push(makeInput(`vcd-${vcdFound}`, year, month, day, hour, 30, gender, location));
    }
  }

  return corpus;
}

describe('Server 200-Chart Corpus Verification — 105 Placed Stars, Vô Chính Diệu, Transit & Cross-Runtime Parity', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('verifies 200 stratified charts (>= 35 Mệnh Vô Chính Diệu), 105 stars, Lưu Động Tinh, Nguyệt Hạn & 100% deep personalized readings', () => {
    const corpus = buildCorpus200();
    expect(corpus).toHaveLength(200);

    const fixedInquiryMs = Date.UTC(2026, 10, 25, 3, 15, 0);
    let vcdCount = 0;
    let chartsWithCollapsedClaims = 0;

    for (const birthInput of corpus) {
      const temporal = normalizeBirthTemporal({
        year: birthInput.year,
        month: birthInput.month,
        day: birthInput.day,
        hour: birthInput.hour,
        minute: birthInput.minute,
        second: 0,
        location: birthInput.birthLocation,
        calendarMode: birthInput.calendarMode,
      });
      const rawChart = compileChartIR({
        temporal,
        gender: birthInput.gender,
        targetYear: birthInput.targetYear,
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

      const res = computeServerChartBundle({
        birthInput,
        customCoinLines: null,
        inquiryNowMs: fixedInquiryMs,
        rectAnswers: [],
        rectStatus: null,
      });
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      const editorialKey = (chip: typeof res.bundle.allProvenanceChips[number]) =>
        JSON.stringify([chip.domain,chip.silo,chip.polarity,chip.classicalSource,chip.claimVi]);
      const sourceIds = new Set(res.bundle.allProvenanceChips.map(chip => chip.nodeId));
      const editorial = res.bundle.allProvenanceChips.filter(chip =>
        chip.silo === 'nam-phai' && !chip.isConflictMember && chip.classicalStatus === 'editorial_synthesis');
      if (new Set(editorial.map(editorialKey)).size < editorial.length) chartsWithCollapsedClaims++;
      for (const section of res.bundle.domainSections) {
        const visible = section.items.filter(chip => !chip.isConflictMember && chip.classicalStatus === 'editorial_synthesis');
        expect(new Set(visible.map(editorialKey)).size, section.id).toBe(visible.length);
        for (const chip of section.items.filter(item => item.isConflictMember)) {
          expect(sourceIds.has(chip.nodeId)).toBe(true);
        }
      }
      const bundle = res.bundle as {
        activeSheet: {
          menhBranch: number;
          palacesByBranch: Array<{
            voChinhDieu: boolean;
            majorStars: Array<{ name: string }>;
            minorStars: Array<{ name: string }>;
            borrowedMajorStars: Array<{ name: string }>;
            tamKhongTypes: string[];
            trietLo: boolean;
            tuanTrung: boolean;
          }>;
        };
        domainSections: Array<{
          id: string;
          items: Array<{ nodeId: string; claimVi: string; classicalSource: string }>;
        }>;
        allProvenanceChips: Array<{
          nodeId: string;
          hanziOriginal?: string;
          hanViet?: string;
          rarityPct?: number;
        }>;
      };

      expect(bundle.activeSheet.palacesByBranch).toHaveLength(12);
      expect(bundle.domainSections).toHaveLength(7);
      expect(bundle.allProvenanceChips.length).toBeGreaterThanOrEqual(6);

      for (const sec of bundle.domainSections) {
        expect(sec.items.length, `${birthInput.id} empty section ${sec.id}`).toBeGreaterThanOrEqual(1);
        for (const chip of sec.items) {
          expect(chip.claimVi.length, `${birthInput.id} short claim in ${chip.nodeId}`).toBeGreaterThanOrEqual(40);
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
        `${birthInput.id} missing classical KB chip with hanziOriginal + hanViet + rarityPct`,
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

    expect(chartsWithCollapsedClaims).toBeGreaterThan(0);
    expect(vcdCount).toBeGreaterThanOrEqual(35);
  });

  it('activates classical Nam Phái pattern rules (KBR-CC-065 Tam Không, KBR-CC-069 Tứ Linh, KBR-CC-071 Phiếm Thủy Đào Hoa)', () => {
    const fixedMs = Date.UTC(2026, 10, 25, 3, 15, 0);

    const pTamKhong = makeInput('np-pc-01', 1964, 8, 6, 20, 30, 'female', 'Hà Nội');
    const r1 = computeServerChartBundle({
      birthInput: pTamKhong,
      customCoinLines: null,
      inquiryNowMs: fixedMs,
      rectAnswers: [],
      rectStatus: null,
    });
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      const chips = r1.bundle.allProvenanceChips as Array<{ nodeId: string }>;
      expect(chips.some((c) => c.nodeId === 'KBR-CC-065')).toBe(true);
    }

    const pTuLinh = makeInput('np-pc-05', 1926, 1, 12, 6, 30, 'female', 'Hà Nội');
    const r2 = computeServerChartBundle({
      birthInput: pTuLinh,
      customCoinLines: null,
      inquiryNowMs: fixedMs,
      rectAnswers: [],
      rectStatus: null,
    });
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      const chips = r2.bundle.allProvenanceChips as Array<{ nodeId: string }>;
      expect(chips.some((c) => c.nodeId === 'KBR-CC-069')).toBe(true);
    }

    const witness = makeInput('phiem-thuy', 1992, 6, 15, 12, 30, 'male', 'Hà Nội');
    const temporal = normalizeBirthTemporal({
      year: witness.year, month: witness.month, day: witness.day, hour: witness.hour,
      minute: witness.minute, second: 0, location: witness.birthLocation, calendarMode: 'VN_UTC7',
    });
    const sheet = compileChartIR({ temporal, gender: witness.gender, targetYear: 2026 }).ziweiNamPhai;
    const menh = sheet.palaces[sheet.menhBranch]!;
    expect([0, 11]).toContain(menh.branchIndex);
    expect(menh.majorStars.some(s => s.name === 'Tham Lang')).toBe(true);
    expect(menh.minorStars.some(s => ['Kình Dương','Đà La'].includes(s.name))).toBe(true);
    const result = computeServerChartBundle({
      birthInput: witness, customCoinLines: null, inquiryNowMs: fixedMs, rectAnswers: [], rectStatus: null,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.bundle.allProvenanceChips.some(c => c.nodeId === 'KBR-CC-071')).toBe(true);
  });

  it('isolates real-time divination from birth time while preserving deterministic birth chartSha256', () => {
    const t1 = Date.UTC(2026, 10, 25, 1, 15, 0);
    const t2 = Date.UTC(2026, 10, 25, 11, 45, 0);

    const profA = makeInput('saigon', 1968, 5, 15, 1, 15, 'male', 'Sài Gòn');
    const profB = makeInput('hanoi', 1996, 10, 12, 9, 30, 'male', 'Quận Hoàn Kiếm, Hà Nội');

    const a1 = computeServerChartBundle({ birthInput: profA, customCoinLines: null, inquiryNowMs: t1, rectAnswers: [], rectStatus: null });
    const b1 = computeServerChartBundle({ birthInput: profB, customCoinLines: null, inquiryNowMs: t1, rectAnswers: [], rectStatus: null });
    const a2 = computeServerChartBundle({ birthInput: profA, customCoinLines: null, inquiryNowMs: t2, rectAnswers: [], rectStatus: null });

    expect(a1.ok && b1.ok && a2.ok).toBe(true);
    if (!a1.ok || !b1.ok || !a2.ok) return;

    const lA1 = a1.bundle.liuyao as { inquiryTimeLabelVi: string; primaryNameVi: string; transformedNameVi: string | null; movingLines: number[] };
    const lB1 = b1.bundle.liuyao as typeof lA1;
    const lA2 = a2.bundle.liuyao as typeof lA1;

    expect(lA1.inquiryTimeLabelVi).toBe(lB1.inquiryTimeLabelVi);
    expect(lA1.primaryNameVi).toBe(lB1.primaryNameVi);
    expect(lA1.transformedNameVi).toBe(lB1.transformedNameVi);
    expect(lA1.movingLines).toEqual(lB1.movingLines);

    expect(lA1.inquiryTimeLabelVi).not.toBe(lA2.inquiryTimeLabelVi);
    expect(
      lA1.primaryNameVi !== lA2.primaryNameVi ||
        lA1.movingLines.join(',') !== lA2.movingLines.join(','),
    ).toBe(true);

    expect(a1.bundle.chartSha256).toBe(a2.bundle.chartSha256);
  });

  it.runIf(HAS_SIBLING_PYTHON_ENGINE)(
    'achieves 0 TS<->Python chartSha256 drift across 200 charts in both civil and true-solar modes via sovana.kernel',
    () => {
      const corpus = buildCorpus200();
      const fixedMs = Date.UTC(2026, 10, 25, 3, 15, 0);

      const vectors = corpus.flatMap(input => (['civil','true-solar'] as const).map(timeMode => {
      const p = {...input,timeMode};
        const r = computeServerChartBundle({
          birthInput: p,
          customCoinLines: null,
          inquiryNowMs: fixedMs,
          rectAnswers: [],
          rectStatus: null,
        });
        if (!r.ok) throw new Error(r.message);
        return {
          id: p.id + '-' + timeMode,
          timeMode,
          year: p.year,
          month: p.month,
          day: p.day,
          hour: p.hour,
          minute: p.minute,
          location: p.birthLocation,
          calendarMode: p.calendarMode,
          gender: p.gender,
          targetYear: p.targetYear,
          tsSha256: r.bundle.chartSha256,
          tsShichenBranch: r.bundle.effectiveShichenBranch,
        };
      }));

      const pyScript = `
import json, sys
from datetime import datetime, timedelta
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
    # Independently reconstruct civil-hour adjustment from the original input.
    # Do not use the TS-computed branch or adjusted temporal as the oracle.
    temporal = t.model_dump(mode="json", by_alias=True)
    solar = temporal["trueSolarTime"]
    location = temporal["location"]["canonicalName"] or row["location"]
    if row["timeMode"] == "civil":
        branch = ((row["hour"] + 1) // 2) % 12
        late = row["hour"] == 23
        shift = (not solar["isLateZi"] and solar["dayOffset"] != 1) if late else solar["dayOffset"] != 0
        if shift or solar["shichenBranch"] != branch:
            correction = (solar["totalCorrectionMs"] + 30000) // 60000
            wall = datetime(row["year"],row["month"],row["day"]) + timedelta(
                days=int(late), minutes=(branch*120 if branch else 40)-correction)
            t = normalize_birth_temporal(year=wall.year, month=wall.month, day=wall.day,
                hour=wall.hour, minute=wall.minute, second=0, location=location,
                calendar_mode=row["calendarMode"])
    elif solar["isLateZi"]:
        # The late Zi policy advances only the lunar calendar. Use local noon
        # on the next solar day so the boundary correction cannot recur.
        day = datetime(solar["year"],solar["month"],solar["day"]) + timedelta(days=1)
        noon = normalize_birth_temporal(year=day.year,month=day.month,day=day.day,
            hour=12,minute=0,second=0,location=location,calendar_mode=row["calendarMode"])
        next_day = noon.model_dump(mode="json",by_alias=True)
        for key in ("lunarVn","lunarCn","lunarActive"):
            temporal[key] = next_day[key]
        temporal["pillars"]["lunarYearPillar"] = next_day["pillars"]["lunarYearPillar"]
        t = type(t).model_validate(temporal)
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
      expect(parsed.checked).toBe(400);
      expect(parsed.mismatches).toEqual([]);
    },
  );
});
