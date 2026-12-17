import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castZiweiChart, compileChartIR, type ZiweiChartIR } from 'sovana-kernel';
import { describe, expect, it } from 'vitest';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(import.meta.url);
const DEMO_FIXTURE_PATH = resolve(__dirname, 'fixtures/demo-profile.json');
const LASOTUVI_DIR = resolve(__dirname, '../../../engines/lasotuvi-vn');
const HAS_LASOTUVI = existsSync(resolve(LASOTUVI_DIR, 'lasotuvi/App.py'));
const IZTRO_PATH = resolve(__dirname, '../../../node_modules/iztro');
const HAS_IZTRO = existsSync(IZTRO_PATH);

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
  temporal: {
    shichenBranch: number;
    shichenBranchVi: string;
    trueSolarTimeFormatted: string;
    lunarYear: number;
    lunarMonth: number;
    lunarDay: number;
    isLeapMonth: boolean;
    effectiveLunarMonth: number;
  };
  ziweiNamPhai: {
    menhBranch: number;
    menhBranchVi: string;
    thanBranch: number;
    thanBranchVi: string;
    cucNumber: number;
    cucNameVi: string;
    banMenhNapAmVi: string;
    tuViBranch: number;
    thienPhuBranch: number;
    tuanTrungBranches: [number, number];
    trietLoBranches: [number, number];
    majorStarsByBranch: Record<
      string,
      Array<{ name: string; brightness: string; sihua: string | null }>
    >;
    vanXuongBranch: number;
    vanXuongBrightness: string;
    vanKhucBranch: number;
    vanKhucBrightness: string;
    vanKhucSihua: string | null;
    hoaTinhBranch: number;
    linhTinhBranch: number;
    phaToaiBranch: number;
    thienKhongBranch: number;
    luuNien2026: {
      yearCanChiVi: string;
      nominalAge: number;
      luuNienPalaceBranch: number;
      activeDaiHanPalaceBranch: number;
      sihua: Array<{ transform: string; starName: string; branchIndex: number }>;
    };
  };
}

interface LasotuviPyOutput {
  menhBranch: number;
  thanBranch: number;
  cucNumber: number;
  tuan: number[];
  triet: number[];
  majorStars: Record<string, number>;
  stars: Record<string, number>;
}

function findStarInfo(chart: ZiweiChartIR, name: string) {
  for (const p of chart.palaces) {
    for (const s of p.majorStars) {
      if (s.name === name) return { branchIndex: p.branchIndex, star: s };
    }
    for (const s of p.minorStars) {
      if (s.name === name) return { branchIndex: p.branchIndex, star: s };
    }
  }
  return null;
}

function runLasotuviBatch(
  cases: Array<{
    lunarDay: number;
    effectiveLunarMonth: number;
    lunarYear: number;
    hBranch: number;
    gender: 'male' | 'female';
  }>,
): LasotuviPyOutput[] {
  const pyScript = `
import importlib, json, sys
sys.path.insert(0, sys.argv[1])
import lasotuvi.Sao as Sao
import lasotuvi.DiaBan as DiaBan
import lasotuvi.AmDuong as AmDuong
import lasotuvi.App as App

MAJOR_MAP = {
    "Tử vi": "Tử Vi",
    "Liêm trinh": "Liêm Trinh",
    "Thiên đồng": "Thiên Đồng",
    "Vũ khúc": "Vũ Khúc",
    "Thái Dương": "Thái Dương",
    "Thiên cơ": "Thiên Cơ",
    "Thiên phủ": "Thiên Phủ",
    "Thái âm": "Thái Âm",
    "Tham lang": "Tham Lang",
    "Cự môn": "Cự Môn",
    "Thiên tướng": "Thiên Tướng",
    "Thiên lương": "Thiên Lương",
    "Thất sát": "Thất Sát",
    "Phá quân": "Phá Quân",
}

STAR_MAP = {
    "Phá toái": "Phá Toái",
    "Hỏa tinh": "Hỏa Tinh",
    "Linh tinh": "Linh Tinh",
    "Lộc tồn": "Lộc Tồn",
    "Kình dương": "Kình Dương",
    "Đà la": "Đà La",
    "Thiên khôi": "Thiên Khôi",
    "Thiên việt": "Thiên Việt",
    "Thiên mã": "Thiên Mã",
    "Đào hoa": "Đào Hoa",
    "Hồng loan": "Hồng Loan",
    "Thiên hỷ": "Thiên Hỷ",
    "Cô thần": "Cô Thần",
    "Quả tú": "Quả Tú",
    "Tang môn": "Tang Môn",
    "Bạch hổ": "Bạch Hổ",
    "Thiên khốc": "Thiên Khốc",
    "Thiên hư": "Thiên Hư",
    "Thiên không": "Thiên Không",
    "Văn xương": "Văn Xương",
    "Văn Khúc": "Văn Khúc",
}

cases = json.load(sys.stdin)
results = []
for c in cases:
    importlib.reload(Sao)
    importlib.reload(DiaBan)
    importlib.reload(AmDuong)
    importlib.reload(App)
    g = 1 if c["gender"] == "male" else -1
    db = App.lapDiaBan(DiaBan.diaBan, c["lunarDay"], c["effectiveLunarMonth"], c["lunarYear"], c["hBranch"] + 1, g, False, 7)
    _, can_nam, _ = AmDuong.ngayThangNamCanChi(c["lunarDay"], c["effectiveLunarMonth"], c["lunarYear"], False, 7)
    hanh_cuc = AmDuong.timCuc(db.cungMenh, can_nam)
    cuc_num = AmDuong.nguHanh(hanh_cuc)["cuc"]
    tuan = sorted([pal.cungSo - 1 for pal in db.thapNhiCung[1:] if getattr(pal, "tuanTrung", False)])
    triet = sorted([pal.cungSo - 1 for pal in db.thapNhiCung[1:] if getattr(pal, "trietLo", False)])
    majors = {}
    stars = {}
    for pal in db.thapNhiCung[1:]:
        b = pal.cungSo - 1
        for s in pal.cungSao:
            ten = s["saoTen"]
            if ten in MAJOR_MAP:
                majors[MAJOR_MAP[ten]] = b
            if ten in STAR_MAP:
                stars[STAR_MAP[ten]] = b
    results.append({
        "menhBranch": db.cungMenh - 1,
        "thanBranch": db.cungThan - 1,
        "cucNumber": cuc_num,
        "tuan": tuan,
        "triet": triet,
        "majorStars": majors,
        "stars": stars,
    })
print(json.dumps(results, ensure_ascii=False))
`;

  const stdout = execFileSync('python', ['-c', pyScript, LASOTUVI_DIR], {
    input: JSON.stringify(cases),
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(stdout.trim()) as LasotuviPyOutput[];
}

describe('Tử Vi Differential Suite vs Canonical Nam Phái (lasotuvi-vn) & Toàn Thư', () => {
  const demoFixture = JSON.parse(readFileSync(DEMO_FIXTURE_PATH, 'utf8')) as DemoFixture;

  it('matches canonical synthetic demo-profile.json fixture (1995-09-28 03:30 Đà Nẵng, nam-phai, yr=2026)', () => {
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

    expect(temporal.trueSolarTime.shichenBranch).toBe(demoFixture.temporal.shichenBranch);
    expect(temporal.trueSolarTime.shichenBranchVi).toBe(demoFixture.temporal.shichenBranchVi);
    expect(temporal.trueSolarTime.formattedTime).toBe(demoFixture.temporal.trueSolarTimeFormatted);
    expect(temporal.lunarActive.lunarYear).toBe(demoFixture.temporal.lunarYear);
    expect(temporal.lunarActive.lunarMonth).toBe(demoFixture.temporal.lunarMonth);
    expect(temporal.lunarActive.lunarDay).toBe(demoFixture.temporal.lunarDay);
    expect(temporal.lunarActive.isLeapMonth).toBe(demoFixture.temporal.isLeapMonth);
    expect(temporal.lunarActive.effectiveLunarMonth).toBe(demoFixture.temporal.effectiveLunarMonth);

    const ir = compileChartIR({
      temporal,
      gender: demoFixture.input.gender,
      targetYear: demoFixture.input.targetYear,
    });
    const np = ir.ziweiNamPhai;
    const fx = demoFixture.ziweiNamPhai;

    expect(np.menhBranch).toBe(fx.menhBranch);
    expect(np.thanBranch).toBe(fx.thanBranch);
    expect(np.cucNumber).toBe(fx.cucNumber);
    expect(np.cucNameVi).toBe(fx.cucNameVi);
    expect(np.banMenhNapAmVi).toBe(fx.banMenhNapAmVi);
    expect(np.tuViBranch).toBe(fx.tuViBranch);
    expect(np.thienPhuBranch).toBe(fx.thienPhuBranch);
    expect([...np.tuanTrungBranches].sort((a, b) => a - b)).toEqual(fx.tuanTrungBranches);
    expect([...np.trietLoBranches].sort((a, b) => a - b)).toEqual(fx.trietLoBranches);

    for (let b = 0; b < 12; b++) {
      const actualMajors = np.palaces[b]!.majorStars.map((s) => ({
        name: s.name,
        brightness: s.brightness,
        sihua: s.sihuaTransform,
      }));
      expect(actualMajors).toEqual(fx.majorStarsByBranch[String(b)]);
    }

    const vx = findStarInfo(np, 'Văn Xương')!;
    expect(vx.branchIndex).toBe(fx.vanXuongBranch);
    expect(vx.star.brightness).toBe(fx.vanXuongBrightness);

    const vk = findStarInfo(np, 'Văn Khúc')!;
    expect(vk.branchIndex).toBe(fx.vanKhucBranch);
    expect(vk.star.brightness).toBe(fx.vanKhucBrightness);
    expect(vk.star.sihuaTransform).toBe(fx.vanKhucSihua);

    expect(findStarInfo(np, 'Hỏa Tinh')!.branchIndex).toBe(fx.hoaTinhBranch);
    expect(findStarInfo(np, 'Linh Tinh')!.branchIndex).toBe(fx.linhTinhBranch);
    expect(findStarInfo(np, 'Phá Toái')!.branchIndex).toBe(fx.phaToaiBranch);
    expect(findStarInfo(np, 'Thiên Không')!.branchIndex).toBe(fx.thienKhongBranch);

    const ln = np.luuNien!;
    expect(ln.yearCanChiVi).toBe(fx.luuNien2026.yearCanChiVi);
    expect(ln.nominalAge).toBe(fx.luuNien2026.nominalAge);
    expect(ln.luuNienPalaceBranch).toBe(fx.luuNien2026.luuNienPalaceBranch);
    expect(ln.activeDaiHanPalaceBranch).toBe(fx.luuNien2026.activeDaiHanPalaceBranch);
    expect(
      ln.luuNienSihua.map((s) => ({
        transform: s.transform,
        starName: s.starName,
        branchIndex: s.branchIndex,
      })),
    ).toEqual(fx.luuNien2026.sihua);
  });

  it.runIf(HAS_LASOTUVI)(
    'achieves 100% parity with live Python lasotuvi-vn across all 12 year-branches, 10 year-stems, both genders, and demo profile',
    () => {
      const inputs: Array<{
        year: number;
        month: number;
        day: number;
        hour: number;
        minute: number;
        location: string;
        gender: 'male' | 'female';
        calendarMode?: 'VN_HISTORICAL' | 'VN_UTC7';
      }> = [
        {
          year: demoFixture.input.year,
          month: demoFixture.input.month,
          day: demoFixture.input.day,
          hour: demoFixture.input.hour,
          minute: demoFixture.input.minute,
          location: demoFixture.input.location,
          gender: demoFixture.input.gender,
          calendarMode: 'VN_HISTORICAL',
        },
      ];

      // Sweep 2000..2011 (all 12 year-branches and all 10 year-stems) across both genders
      for (let y = 2000; y <= 2011; y++) {
        inputs.push({
          year: y,
          month: 6,
          day: 15,
          hour: (y * 3) % 24,
          minute: 30,
          location: 'Hà Nội',
          gender: y % 2 === 0 ? 'male' : 'female',
        });
        inputs.push({
          year: y,
          month: 10,
          day: 20,
          hour: (y * 5 + 1) % 24,
          minute: 15,
          location: 'Đà Nẵng',
          gender: y % 2 === 0 ? 'female' : 'male',
        });
      }

      const tsCharts = inputs.map((inp) => {
        const temporal = normalizeBirthTemporal({
          year: inp.year,
          month: inp.month,
          day: inp.day,
          hour: inp.hour,
          minute: inp.minute,
          location: inp.location,
          calendarMode: inp.calendarMode ?? 'VN_UTC7',
        });
        const np = castZiweiChart(temporal, inp.gender, 'nam-phai');
        return { inp, temporal, np };
      });

      const pyResults = runLasotuviBatch(
        tsCharts.map(({ inp, temporal }) => ({
          lunarDay: temporal.lunarActive.lunarDay,
          effectiveLunarMonth: temporal.lunarActive.effectiveLunarMonth,
          lunarYear: temporal.lunarActive.lunarYear,
          hBranch: temporal.trueSolarTime.shichenBranch,
          gender: inp.gender,
        })),
      );

      expect(pyResults).toHaveLength(tsCharts.length);

      const parityStars = [
        'Phá Toái',
        'Hỏa Tinh',
        'Linh Tinh',
        'Lộc Tồn',
        'Kình Dương',
        'Đà La',
        'Thiên Khôi',
        'Thiên Việt',
        'Thiên Mã',
        'Đào Hoa',
        'Hồng Loan',
        'Thiên Hỷ',
        'Cô Thần',
        'Quả Tú',
        'Tang Môn',
        'Bạch Hổ',
        'Thiên Khốc',
        'Thiên Hư',
        'Thiên Không',
        'Văn Xương',
        'Văn Khúc',
      ] as const;

      for (let i = 0; i < tsCharts.length; i++) {
        const { np } = tsCharts[i]!;
        const py = pyResults[i]!;

        expect(np.menhBranch).toBe(py.menhBranch);
        expect(np.thanBranch).toBe(py.thanBranch);
        expect(np.cucNumber).toBe(py.cucNumber);
        expect([...np.tuanTrungBranches].sort((a, b) => a - b)).toEqual(py.tuan);
        expect([...np.trietLoBranches].sort((a, b) => a - b)).toEqual(py.triet);

        for (const [starName, pyBranch] of Object.entries(py.majorStars)) {
          expect(findStarInfo(np, starName)?.branchIndex).toBe(pyBranch);
        }
        for (const starName of parityStars) {
          expect(findStarInfo(np, starName)?.branchIndex, `case=${i} star=${starName}`).toBe(
            py.stars[starName],
          );
        }
      }
    },
  );

  it('enforces Toàn Thư silo rules for Phá Toái ([5,1,9]), Hỏa/Linh Tỵ-Dậu-Sửu ([3,10]), and Thiên Không across all 12 branches', () => {
    const ttExpectedMod3 = [5, 1, 9] as const;
    for (let y = 2000; y <= 2011; y++) {
      const t = normalizeBirthTemporal({
        year: y,
        month: 6,
        day: 15,
        hour: 0,
        minute: 30,
        location: 'Hà Nội',
      });
      const yb = t.pillars.lunarYearPillar.branchIndex;
      const tt = castZiweiChart(t, 'male', 'toan-thu');
      expect(findStarInfo(tt, 'Phá Toái')?.branchIndex).toBe(ttExpectedMod3[yb % 3]);
      expect(findStarInfo(tt, 'Thiên Không')?.branchIndex).toBe((yb + 1) % 12);
    }
    const tTy = normalizeBirthTemporal({
      year: 2001,
      month: 6,
      day: 15,
      hour: 0,
      minute: 30,
      location: 'Hà Nội',
    });
    const ttTy = castZiweiChart(tTy, 'male', 'toan-thu');
    expect(findStarInfo(ttTy, 'Hỏa Tinh')?.branchIndex).toBe(3);
    expect(findStarInfo(ttTy, 'Linh Tinh')?.branchIndex).toBe(10);

    // Synthetic reference profile in toan-thu (1995-09-28 03:30 Đà Nẵng, hBranch=2): Hỏa Tinh=Hợi (11), Linh Tinh=Tý (0)
    const tDemo = normalizeBirthTemporal({
      year: demoFixture.input.year,
      month: demoFixture.input.month,
      day: demoFixture.input.day,
      hour: demoFixture.input.hour,
      minute: demoFixture.input.minute,
      location: demoFixture.input.location,
      calendarMode: demoFixture.input.calendarMode,
      leapMonthPolicy: demoFixture.input.leapMonthPolicy,
    });
    const ttDemo = castZiweiChart(tDemo, demoFixture.input.gender, 'toan-thu');
    expect(findStarInfo(ttDemo, 'Hỏa Tinh')?.branchIndex).toBe(11);
    expect(findStarInfo(ttDemo, 'Linh Tinh')?.branchIndex).toBe(0);
  });

  it.runIf(HAS_IZTRO)(
    'matches live iztro on toan-thu Hỏa Tinh and Linh Tinh across all 12 birth hours, both genders, and all 4 year-branch triads',
    () => {
      const { astro } = require(IZTRO_PATH) as {
        astro: {
          bySolar: (
            solarDateStr: string,
            timeIndex: number,
            gender: '男' | '女',
            fixLeap: boolean,
            language: string,
          ) => {
            palaces: Array<{
              earthlyBranch: string;
              minorStars: Array<{ name: string }>;
            }>;
          };
        };
      };
      const ZH_TO_IDX: Record<string, number> = {
        子: 0, 丑: 1, 寅: 2, 卯: 3, 辰: 4, 巳: 5,
        午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11,
      };

      const dates = [
        { year: 2010, month: 6, day: 15 }, // Dần
        { year: 2004, month: 6, day: 15 }, // Thân
        { year: 2001, month: 6, day: 15 }, // Tỵ
        { year: 2007, month: 6, day: 15 }, // Hợi
        { year: 1960, month: 1, day: 15 }, // Kỷ Hợi (direction=-1)
        { year: 1995, month: 9, day: 28 }, // Ất Hợi (synthetic leap-month reference)
      ];

      for (const dt of dates) {
        const solarStr = `${dt.year}-${String(dt.month).padStart(2, '0')}-${String(dt.day).padStart(2, '0')}`;
        for (let hb = 0; hb < 12; hb++) {
          const hour = hb === 0 ? 0 : hb * 2 - 1;
          const t = normalizeBirthTemporal({
            year: dt.year,
            month: dt.month,
            day: dt.day,
            hour,
            minute: 30,
            location: 'Hà Nội',
            calendarMode: 'VN_UTC7',
          });
          expect(t.trueSolarTime.shichenBranch).toBe(hb);
          for (const gender of ['male', 'female'] as const) {
            const tt = castZiweiChart(t, gender, 'toan-thu');
            const iz = astro.bySolar(solarStr, hb, gender === 'male' ? '男' : '女', true, 'zh-CN');
            let izHuo = -1;
            let izLing = -1;
            for (const p of iz.palaces) {
              const b = ZH_TO_IDX[p.earthlyBranch]!;
              if (p.minorStars.some((s) => s.name === '火星')) izHuo = b;
              if (p.minorStars.some((s) => s.name === '铃星')) izLing = b;
            }
            expect(findStarInfo(tt, 'Hỏa Tinh')?.branchIndex, `${solarStr} hb=${hb} ${gender}`).toBe(izHuo);
            expect(findStarInfo(tt, 'Linh Tinh')?.branchIndex, `${solarStr} hb=${hb} ${gender}`).toBe(izLing);
          }
        }
      }
    },
  );

  it('handles leap months (1995-09-28 and 1985-04-16) across keep, split-15, and next-month policies', () => {
    // 1995-09-28 = 05/08 Nhuận (lunarDay = 5 <= 15)
    const keep1995 = normalizeBirthTemporal({
      year: 1995,
      month: 9,
      day: 28,
      hour: 3,
      minute: 30,
      location: 'Đà Nẵng',
      leapMonthPolicy: 'keep',
    });
    const split1995 = normalizeBirthTemporal({
      year: 1995,
      month: 9,
      day: 28,
      hour: 3,
      minute: 30,
      location: 'Đà Nẵng',
      leapMonthPolicy: 'split-15',
    });
    const next1995 = normalizeBirthTemporal({
      year: 1995,
      month: 9,
      day: 28,
      hour: 3,
      minute: 30,
      location: 'Đà Nẵng',
      leapMonthPolicy: 'next-month',
    });
    expect(keep1995.lunarActive.isLeapMonth).toBe(true);
    expect(keep1995.lunarActive.effectiveLunarMonth).toBe(8);
    expect(split1995.lunarActive.effectiveLunarMonth).toBe(8);
    expect(next1995.lunarActive.effectiveLunarMonth).toBe(9);
    expect(castZiweiChart(next1995, 'male', 'nam-phai').menhBranch).not.toBe(
      castZiweiChart(keep1995, 'male', 'nam-phai').menhBranch,
    );

    // 1985-04-16 = 27/02 Nhuận (lunarDay = 27 > 15)
    const keep1985 = normalizeBirthTemporal({
      year: 1985,
      month: 4,
      day: 16,
      hour: 10,
      minute: 0,
      location: 'Thừa Thiên Huế',
      leapMonthPolicy: 'keep',
    });
    const split1985 = normalizeBirthTemporal({
      year: 1985,
      month: 4,
      day: 16,
      hour: 10,
      minute: 0,
      location: 'Thừa Thiên Huế',
      leapMonthPolicy: 'split-15',
    });
    expect(keep1985.lunarActive.isLeapMonth).toBe(true);
    expect(keep1985.lunarActive.effectiveLunarMonth).toBe(2);
    expect(split1985.lunarActive.effectiveLunarMonth).toBe(3);
  });

  it('handles midnight / late-Zishi boundaries (22:50..01:05) and 1968 Sài Gòn UTC+8 historical timezone', () => {
    const tLate = normalizeBirthTemporal({
      year: 1995,
      month: 9,
      day: 27,
      hour: 23,
      minute: 15,
      location: 'Hà Nội',
      lateZiPolicy: 'next-day',
    });
    const tEarly = normalizeBirthTemporal({
      year: 1995,
      month: 9,
      day: 28,
      hour: 0,
      minute: 30,
      location: 'Hà Nội',
      lateZiPolicy: 'next-day',
    });
    expect(tLate.trueSolarTime.shichenBranch).toBe(0);
    expect(tEarly.trueSolarTime.shichenBranch).toBe(0);
    expect(tLate.pillars.dayPillar.labelVi).toBe(tEarly.pillars.dayPillar.labelVi);

    const t1968 = normalizeBirthTemporal({
      year: 1968,
      month: 1,
      day: 29,
      hour: 1,
      minute: 15,
      location: 'Sài Gòn',
      calendarMode: 'VN_HISTORICAL',
    });
    expect(t1968.timezone.utcOffsetSeconds).toBe(28_800);
    expect(t1968.trueSolarTime.shichenBranch).toBe(0);
  });
});
