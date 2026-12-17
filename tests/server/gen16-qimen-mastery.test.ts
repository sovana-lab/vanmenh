import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { renderMcpToolMarkdown } from '../../api/_lib/mcp/renderers.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import thienThoiRoute, {
  buildQimenClassicalAnalysis,
  detectNguBatNgoThoi,
  getOppositePalaceSafe,
  KHAC_UNG_TABLE,
  NGU_BAT_NGO_THOI_MAP,
  normalizeEffectivePalace,
  QIMEN_ACTIVE_STEMS,
  type QimenWasmChart,
  type QimenWasmPalace,
  type ThienThoiWithQimenResponse,
} from '../../api/thien-thoi.js';

const ROOT_DIR = path.resolve(process.cwd());

const TRIGRAM_META: Record<number, { directionVi: string; trigramVi: string; elementVi: string }> = {
  1: { directionVi: 'Bắc', trigramVi: 'Khảm', elementVi: 'Thủy' },
  2: { directionVi: 'Tây Nam', trigramVi: 'Khôn', elementVi: 'Thổ' },
  3: { directionVi: 'Đông', trigramVi: 'Chấn', elementVi: 'Mộc' },
  4: { directionVi: 'Đông Nam', trigramVi: 'Tốn', elementVi: 'Mộc' },
  5: { directionVi: 'Trung Cung', trigramVi: 'Trung', elementVi: 'Thổ' },
  6: { directionVi: 'Tây Bắc', trigramVi: 'Càn', elementVi: 'Kim' },
  7: { directionVi: 'Tây', trigramVi: 'Đoài', elementVi: 'Kim' },
  8: { directionVi: 'Đông Bắc', trigramVi: 'Cấn', elementVi: 'Thổ' },
  9: { directionVi: 'Nam', trigramVi: 'Ly', elementVi: 'Hỏa' },
};

function makeOuterPalace(
  palace: number,
  overrides: Partial<QimenWasmPalace> = {},
): QimenWasmPalace {
  const meta = TRIGRAM_META[palace]!;
  return {
    palace,
    directionVi: meta.directionVi,
    trigramVi: meta.trigramVi,
    elementVi: meta.elementVi,
    heavenStemIndex: 1,
    heavenStemVi: 'Ất',
    earthStemIndex: 2,
    earthStemVi: 'Bính',
    carriedHeavenStemIndex: null,
    carriedHeavenStemVi: null,
    carriedStarId: null,
    carriedStarVi: null,
    starId: 'thien-tam',
    starVi: 'Thiên Tâm',
    starElementVi: 'Kim',
    gateId: 'khai-mon',
    gateVi: 'Khai Môn',
    gateElementVi: 'Kim',
    deityId: 'truc-phu',
    deityVi: 'Trực Phù',
    isTrucPhu: false,
    isTrucSu: false,
    isMaTinh: false,
    isTuanKhong: false,
    ...overrides,
  };
}

function makePostRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/thien-thoi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function collectNonLibApiRoutes(dir: string, relBase = ''): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '_lib') continue;
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...collectNonLibApiRoutes(full, rel));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      results.push(rel);
    }
  }
  return results;
}

beforeAll(async () => {
  await ensureServerDataReady();
});

afterEach(() => {
  resetRateLimitStore();
});

describe('Gen-16B Kỳ Môn Độn Giáp Classical Mastery, Pillar Parity & MCP Enrichment', () => {
  it('keeps Vercel Hobby non-_lib api/ route count strictly at 12/12', () => {
    const routes = collectNonLibApiRoutes(path.join(ROOT_DIR, 'api'));
    expect(routes).toHaveLength(12);
    expect(routes).toContain('thien-thoi.ts');
  });

  it('Case 1 (2026-06-15 10:55 Đà Nẵng): synchronizes root Can-Chi pillars with qimen.pillars, flags Mã Xung Không on P2, and evaluates carried stem on P1', async () => {
    const res = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-15',
        time: '10:55',
        location: 'Đà Nẵng',
        calendarMode: 'VN_HISTORICAL',
        intent: 'tong-quan',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as ThienThoiWithQimenResponse;

    // P0: Root pillars MUST match qimen.pillars 100% (Đà Nẵng True Solar Time = 11:07 -> Giờ Ngọ / Nhâm Ngọ!)
    expect(data.canChiYear).toBe(data.qimen.pillars.year.labelVi);
    expect(data.canChiMonth).toBe(data.qimen.pillars.month.labelVi);
    expect(data.canChiDay).toBe(data.qimen.pillars.day.labelVi);
    expect(data.canChiHour).toBe('Nhâm Ngọ');
    expect(data.canChiHour).toBe(data.qimen.pillars.hour.labelVi);
    expect(data.hourCanChiVi).toBe('Nhâm Ngọ');
    expect(data.shichenBranch).toBe(6);
    expect(data.shichenNameVi).toBe('Ngọ');
    expect(data.shichenLabel).toBe('Giờ Ngọ (Nhâm Ngọ)');
    expect(data.solarTermVi).toBe(data.qimen.solarTermVi);

    // P2 Khôn has BOTH isMaTinh && isTuanKhong -> Mã Xung Không Tắc Thực
    const p2 = data.qimenAnalysis.palaces.find((p) => p.palace === 2)!;
    expect(p2.isMaTinh).toBe(true);
    expect(p2.isTuanKhong).toBe(true);
    expect(p2.isMaXungKhong).toBe(true);
    expect(p2.tuanKhongEffect).toBe('ma-xung-khong');
    expect(p2.reasonsVi.some((r) => r.includes('Mã Xung Không Tắc Thực'))).toBe(true);

    // P1 Khảm carries Quý from Trung Cung 5 over Earth Kỷ -> carriedKhacUng Quý+Kỷ (Hoa Cái Địa Hộ)
    const p1 = data.qimenAnalysis.palaces.find((p) => p.palace === 1)!;
    expect(p1.carriedHeavenStemVi).toBe('Quý');
    expect(p1.carriedKhacUng?.pair).toBe('Quý+Kỷ');
    expect(p1.carriedKhacUng?.nameVi).toBe('Hoa Cái Địa Hộ');
    expect(p1.isCenterCarrier).toBe(true);
  });

  it('Case 2 (2026-06-19 11:30 Hà Nội): detects Ngũ Bất Ngộ Thời (Giáp Tý day + Canh Ngọ hour) and overrides upbeat summary', async () => {
    const res = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-19',
        time: '11:30',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent: 'dam-phan',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as ThienThoiWithQimenResponse;

    expect(data.canChiDay).toBe('Giáp Tý');
    expect(data.canChiHour).toBe('Canh Ngọ');
    expect(data.qimenAnalysis.structuralPatterns.isNguBatNgoThoi).toBe(true);
    expect(data.qimenAnalysis.structuralPatterns.nguBatNgoThoi.active).toBe(true);
    expect(
      data.qimenAnalysis.structuralPatterns.labelsVi.some((l) => l.includes('Ngũ Bất Ngộ Thời')),
    ).toBe(true);
    expect(data.qimenAnalysis.structuralPatterns.summaryVi).not.toContain('thông suốt');
    expect(data.qimenAnalysis.structuralPatterns.summaryVi).toContain('Ngũ Bất Ngộ Thời');
    expect(data.qimenAnalysis.directionalAdviceVi).toContain('Ngũ Bất Ngộ Thời');

    // Verify all 10 classical Ngũ Bất Ngộ Thời pairs
    expect(Object.keys(NGU_BAT_NGO_THOI_MAP)).toHaveLength(10);
    for (const [dayStem, hourStem] of Object.entries(NGU_BAT_NGO_THOI_MAP)) {
      const hit = detectNguBatNgoThoi(dayStem, hourStem);
      expect(hit.active, `${dayStem}->${hourStem}`).toBe(true);
      expect(hit.labelVi).toContain('Ngũ Bất Ngộ Thời');
    }
    expect(detectNguBatNgoThoi('Giáp', 'Tân').active).toBe(false);
    expect(detectNguBatNgoThoi('Canh', 'Nhâm').active).toBe(false);
  });

  it('Case 3 (2026-06-21 15:00 vs 16:00 Hà Nội): verifies Hạ Chí Dương->Âm flip, Bát Thần direction reversal, Thiên/Thần Độn, and Đinh+Ất != Nhân Độn', async () => {
    const res15 = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-21',
        time: '15:00',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent: 'xuat-hanh',
      }),
    );
    resetRateLimitStore();
    const res16 = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-21',
        time: '16:00',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent: 'ky-ket',
      }),
    );
    expect(res15.status).toBe(200);
    expect(res16.status).toBe(200);
    const chart15 = (await res15.json()) as ThienThoiWithQimenResponse;
    const chart16 = (await res16.json()) as ThienThoiWithQimenResponse;

    // Yang Dun (Mang Chủng 6) -> Yin Dun (Hạ Chí 9)
    expect(chart15.qimen.isYangDun).toBe(true);
    expect(chart15.qimen.solarTermVi).toBe('Mang Chủng');
    expect(chart15.qimen.juNumber).toBe(6);

    expect(chart16.qimen.isYangDun).toBe(false);
    expect(chart16.qimen.solarTermVi).toBe('Hạ Chí');
    expect(chart16.qimen.juNumber).toBe(9);

    // Bát Thần clockwise in Yang Dun (P4 Trực Phù -> P9 Đằng Xà -> P2 Thái Âm -> P7 Lục Hợp)
    const deityAt = (chart: ThienThoiWithQimenResponse, pal: number) =>
      chart.qimen.palaces.find((p) => p.palace === pal)?.deityId;
    expect([deityAt(chart15, 4), deityAt(chart15, 9), deityAt(chart15, 2), deityAt(chart15, 7)]).toEqual([
      'truc-phu',
      'dang-xa',
      'thai-am',
      'luc-hop',
    ]);
    // Bát Thần counter-clockwise in Yin Dun (P2 Trực Phù -> P9 Đằng Xà -> P4 Thái Âm -> P3 Lục Hợp)
    expect([deityAt(chart16, 2), deityAt(chart16, 9), deityAt(chart16, 4), deityAt(chart16, 3)]).toEqual([
      'truc-phu',
      'dang-xa',
      'thai-am',
      'luc-hop',
    ]);

    // 15:00 P3 has Thiên Bính + Địa Đinh + Sinh Môn + Cửu Thiên -> Thiên Độn & Thần Độn!
    const p3At15 = chart15.qimenAnalysis.palaces.find((p) => p.palace === 3)!;
    expect(p3At15.cuuDon.map((d) => d.id)).toEqual(expect.arrayContaining(['thien-don', 'than-don']));

    // 16:00 P1 has Đinh+Ất + Cảnh Môn + Huyền Vũ -> Ngọc Nữ Kỳ Sinh ONLY (NOT Nhân Độn!)
    const p1At16 = chart16.qimenAnalysis.palaces.find((p) => p.palace === 1)!;
    expect(p1At16.khacUng?.pair).toBe('Đinh+Ất');
    expect(p1At16.khacUng?.nameVi).toBe('Ngọc Nữ Kỳ Sinh');
    expect(p1At16.khacUng?.nameVi).not.toContain('Nhân Độn');
    expect(p1At16.cuuDon.some((d) => d.id === 'nhan-don')).toBe(false);
  });

  it('Case 4 (2026-06-22 10:30 Hà Nội): handles Trung Cung 5 (Ký Khôn 2) safely without OPPOSITE_PALACE[5] undefined dereference', async () => {
    const res = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-22',
        time: '10:30',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent: 'thi-cu',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as ThienThoiWithQimenResponse;

    expect(data.qimen.xunHead.palace).toBe(5);
    expect(data.qimen.trucPhu.originPalace).toBe(5);
    expect(data.qimen.trucSu.originPalace).toBe(5);
    expect(data.qimenAnalysis.centerPalaceConventionVi).toBe('Ký Khôn 2');
    expect(data.qimenAnalysis.centerPalace.conventionVi).toBe('Ký Khôn 2');
    expect(data.qimenAnalysis.centerPalace.carrierPalace).toBe(1);

    // Carrier P1 evaluates carriedHeavenStemVi (Nhâm+Ất -> Tiểu Xà Đắc Thế)
    const p1 = data.qimenAnalysis.palaces.find((p) => p.palace === 1)!;
    expect(p1.carriedHeavenStemVi).toBe('Nhâm');
    expect(p1.carriedStarVi).toBe('Thiên Cầm');
    expect(p1.carriedKhacUng?.pair).toBe('Nhâm+Ất');
    expect(p1.carriedKhacUng?.nameVi).toBe('Tiểu Xà Đắc Thế');

    // Safe palace-5 helper maps 5 -> 2 (opposite 8)
    expect(normalizeEffectivePalace(5)).toBe(2);
    expect(getOppositePalaceSafe(5)).toBe(8);

    // Synthetic originPalace 5 with target 8 -> Phản Ngâm; target 2 -> Phục Ngâm
    const syntheticPalaces = [1, 2, 3, 4, 6, 7, 8, 9].map((pal) => makeOuterPalace(pal));
    const phanFrom5 = buildQimenClassicalAnalysis({
      juLabelVi: 'Âm Độn 9 Cục',
      trucPhu: { originPalace: 5, starId: 'thien-cam', starVi: 'Thiên Cầm', targetPalace: 8 },
      trucSu: { originPalace: 5, gateId: 'tu-mon', gateVi: 'Tử Môn', targetPalace: 8 },
      palaces: syntheticPalaces,
    } as Partial<QimenWasmChart> as QimenWasmChart);
    expect(phanFrom5.structuralPatterns.isPhanNgam).toBe(true);
    expect(phanFrom5.structuralPatterns.phanNgamKind).toBe('toan-ban');

    const phucFrom5 = buildQimenClassicalAnalysis({
      juLabelVi: 'Âm Độn 9 Cục',
      trucPhu: { originPalace: 5, starId: 'thien-cam', starVi: 'Thiên Cầm', targetPalace: 2 },
      trucSu: { originPalace: 5, gateId: 'tu-mon', gateVi: 'Tử Môn', targetPalace: 2 },
      palaces: syntheticPalaces,
    } as Partial<QimenWasmChart> as QimenWasmChart);
    expect(phucFrom5.structuralPatterns.isPhucNgam).toBe(true);
    expect(phucFrom5.structuralPatterns.phucNgamKind).toBe('toan-ban');
  });

  it('Case 5 (2026-12-22 08:00 Hà Nội): computes Đông Chí Dương Độn 7 Cục (Trung Nguyên) with synchronized pillars', async () => {
    const res = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-12-22',
        time: '08:00',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent: 'cau-tai',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as ThienThoiWithQimenResponse;

    expect(data.qimen.isYangDun).toBe(true);
    expect(data.qimen.solarTermVi).toBe('Đông Chí');
    expect(data.qimen.juNumber).toBe(7);
    expect(data.qimen.yuanVi).toBe('Trung Nguyên');
    expect(data.canChiHour).toBe(data.qimen.pillars.hour.labelVi);
  });

  it('covers ALL 81/81 KHAC_UNG_TABLE entries, conditional Ất+Kỷ (Nhật Kỳ Nhập Vụ), and separates Đinh+Ất vs Nhân Độn vs Ngọc Nữ Thủ Môn', () => {
    expect(Object.keys(KHAC_UNG_TABLE)).toHaveLength(81);
    for (const h of QIMEN_ACTIVE_STEMS) {
      for (const e of QIMEN_ACTIVE_STEMS) {
        const key = `${h}+${e}`;
        const spec = KHAC_UNG_TABLE[key];
        expect(spec, `Missing Khắc Ứng entry ${key}`).toBeDefined();
        expect(spec!.nameVi.length).toBeGreaterThan(2);
        expect(['cat', 'trung', 'hung']).toContain(spec!.polarity);
        expect(Number.isFinite(spec!.scoreDelta)).toBe(true);
        expect(spec!.meaningVi.length).toBeGreaterThan(10);
      }
    }

    // Ất+Kỷ default is 'trung' ("bị thổ ám muội"), hung with Tử Môn, 'cat' ONLY with Khai Môn (Địa Độn)
    expect(KHAC_UNG_TABLE['Ất+Kỷ']!.polarity).toBe('trung');
    expect(KHAC_UNG_TABLE['Ất+Kỷ']!.meaningVi).toContain('ám muội');

    const atKyNeutral = buildQimenClassicalAnalysis({
      palaces: [makeOuterPalace(6, { heavenStemVi: 'Ất', earthStemVi: 'Kỷ', gateId: 'do-mon', gateVi: 'Đỗ Môn' })],
    });
    expect(atKyNeutral.palaces[0]!.khacUng?.polarity).toBe('trung');

    const atKyHung = buildQimenClassicalAnalysis({
      palaces: [makeOuterPalace(6, { heavenStemVi: 'Ất', earthStemVi: 'Kỷ', gateId: 'tu-mon', gateVi: 'Tử Môn' })],
    });
    expect(atKyHung.palaces[0]!.khacUng?.polarity).toBe('hung');

    const atKyDiaDon = buildQimenClassicalAnalysis({
      palaces: [makeOuterPalace(6, { heavenStemVi: 'Ất', earthStemVi: 'Kỷ', gateId: 'khai-mon', gateVi: 'Khai Môn' })],
    });
    expect(atKyDiaDon.palaces[0]!.khacUng?.polarity).toBe('cat');
    expect(atKyDiaDon.palaces[0]!.cuuDon.some((d) => d.id === 'dia-don')).toBe(true);

    // Đinh+Ất alone = Ngọc Nữ Kỳ Sinh; Nhân Độn = Heaven Đinh + Hưu Môn + Thái Âm; Ngọc Nữ Thủ Môn = Trực Sử + Earth Đinh
    const dinhAtOnly = buildQimenClassicalAnalysis({
      palaces: [
        makeOuterPalace(9, {
          heavenStemVi: 'Đinh',
          earthStemVi: 'Ất',
          gateId: 'canh-mon',
          gateVi: 'Cảnh Môn',
          deityId: 'luc-hop',
          deityVi: 'Lục Hợp',
        }),
      ],
    });
    expect(dinhAtOnly.palaces[0]!.khacUng?.nameVi).toBe('Ngọc Nữ Kỳ Sinh');
    expect(dinhAtOnly.palaces[0]!.cuuDon.some((d) => d.id === 'nhan-don')).toBe(false);
    expect(dinhAtOnly.palaces[0]!.isNgocNuThuMon).toBe(false);

    const trueNhanDonAndNgocNu = buildQimenClassicalAnalysis({
      palaces: [
        makeOuterPalace(1, {
          heavenStemVi: 'Đinh',
          earthStemVi: 'Quý',
          gateId: 'huu-mon',
          gateVi: 'Hưu Môn',
          deityId: 'thai-am',
          deityVi: 'Thái Âm',
          isTrucSu: true,
        }),
        makeOuterPalace(6, {
          heavenStemVi: 'Mậu',
          earthStemVi: 'Đinh',
          gateId: 'khai-mon',
          gateVi: 'Khai Môn',
          isTrucSu: true,
        }),
      ],
    });
    expect(trueNhanDonAndNgocNu.palaces[0]!.cuuDon.some((d) => d.id === 'nhan-don')).toBe(true);
    expect(trueNhanDonAndNgocNu.palaces[0]!.isTamKyDacSu).toBe(true);
    expect(trueNhanDonAndNgocNu.palaces[1]!.isNgocNuThuMon).toBe(true);
    expect(trueNhanDonAndNgocNu.structuralPatterns.ngocNuThuMonPalace).toBe(6);
  });

  it('detects all 9 Cửu Độn, Tam Kỳ Nhập Mộ, Thời Can Nhập Mộ, and contextualized Tuần Không polarity + Mã Xung Không', () => {
    const cuuDonChart = buildQimenClassicalAnalysis({
      pillars: {
        year: { stemIndex: 2, branchIndex: 6, stemVi: 'Bính', branchVi: 'Ngọ', labelVi: 'Bính Ngọ' },
        month: { stemIndex: 0, branchIndex: 6, stemVi: 'Giáp', branchVi: 'Ngọ', labelVi: 'Giáp Ngọ' },
        day: { stemIndex: 4, branchIndex: 0, stemVi: 'Mậu', branchVi: 'Tý', labelVi: 'Mậu Tý' },
        hour: { stemIndex: 2, branchIndex: 4, stemVi: 'Bính', branchVi: 'Thìn', labelVi: 'Bính Thìn' },
      },
      palaces: [
        // P1: Long Độn (Ất + Hưu + Khảm 1)
        makeOuterPalace(1, { heavenStemVi: 'Ất', earthStemVi: 'Tân', gateId: 'huu-mon', gateVi: 'Hưu Môn' }), // also Vân Độn
        // P2: Địa Độn (Ất + Kỷ + Khai Môn) + Ất Nhập Mộ Khôn 2
        makeOuterPalace(2, { heavenStemVi: 'Ất', earthStemVi: 'Kỷ', gateId: 'khai-mon', gateVi: 'Khai Môn' }),
        // P3: Thiên Độn + Thần Độn (Bính + Đinh + Sinh + Cửu Thiên)
        makeOuterPalace(3, {
          heavenStemVi: 'Bính',
          earthStemVi: 'Đinh',
          gateId: 'sinh-mon',
          gateVi: 'Sinh Môn',
          deityId: 'cuu-thien',
          deityVi: 'Cửu Thiên',
        }),
        // P4: Phong Độn (Ất + Khai + Tốn 4) + Quỷ Độn (Ất + Khai + Cửu Địa)
        makeOuterPalace(4, {
          heavenStemVi: 'Ất',
          earthStemVi: 'Mậu',
          gateId: 'khai-mon',
          gateVi: 'Khai Môn',
          deityId: 'cuu-dia',
          deityVi: 'Cửu Địa',
        }),
        // P6: Bính (Thời Can & Tam Kỳ) Nhập Mộ tại Càn 6!
        makeOuterPalace(6, { heavenStemVi: 'Bính', earthStemVi: 'Mậu', gateId: 'canh-mon', gateVi: 'Cảnh Môn' }),
        // P7: Nhân Độn (Đinh + Hưu + Thái Âm)
        makeOuterPalace(7, {
          heavenStemVi: 'Đinh',
          earthStemVi: 'Mậu',
          gateId: 'huu-mon',
          gateVi: 'Hưu Môn',
          deityId: 'thai-am',
          deityVi: 'Thái Âm',
        }),
        // P8: Hổ Độn (Ất + Tân + Sinh + Cấn 8)
        makeOuterPalace(8, { heavenStemVi: 'Ất', earthStemVi: 'Tân', gateId: 'sinh-mon', gateVi: 'Sinh Môn' }),
      ],
    } as Partial<QimenWasmChart> as QimenWasmChart);

    const detectedCuuDonIds = new Set(cuuDonChart.cuuDonHighlights.map((d) => d.id));
    expect([...detectedCuuDonIds]).toEqual(
      expect.arrayContaining([
        'thien-don',
        'dia-don',
        'nhan-don',
        'than-don',
        'quy-don',
        'phong-don',
        'van-don',
        'long-don',
        'ho-don',
      ]),
    );
    expect(cuuDonChart.structuralPatterns.isThoiCanNhapMo).toBe(true);
    expect(cuuDonChart.structuralPatterns.thoiCanNhapMoPalace).toBe(6);
    expect(cuuDonChart.palaces.find((p) => p.palace === 6)?.isTamKyNhapMo).toBe(true);

    // Polarity-sensitive Tuần Không & Mã Xung Không scoring
    const baseHung = makeOuterPalace(7, {
      heavenStemVi: 'Canh',
      earthStemVi: 'Quý',
      gateId: 'tu-mon',
      gateVi: 'Tử Môn',
      gateElementVi: 'Thổ',
      deityId: 'bach-ho',
      deityVi: 'Bạch Hổ',
    });
    const hungNormal = buildQimenClassicalAnalysis({ palaces: [{ ...baseHung, isTuanKhong: false }] }).palaces[0]!;
    const hungVoid = buildQimenClassicalAnalysis({ palaces: [{ ...baseHung, isTuanKhong: true }] }).palaces[0]!;
    expect(hungVoid.tuanKhongEffect).toBe('hung-khong-tac-cat');
    expect(hungVoid.score).toBeGreaterThan(hungNormal.score);

    const baseCat = makeOuterPalace(6, {
      heavenStemVi: 'Mậu',
      earthStemVi: 'Bính',
      gateId: 'khai-mon',
      gateVi: 'Khai Môn',
      gateElementVi: 'Kim',
      deityId: 'truc-phu',
      deityVi: 'Trực Phù',
    });
    const catNormal = buildQimenClassicalAnalysis({ palaces: [{ ...baseCat, isTuanKhong: false }] }).palaces[0]!;
    const catVoid = buildQimenClassicalAnalysis({ palaces: [{ ...baseCat, isTuanKhong: true }] }).palaces[0]!;
    const catMaXungKhong = buildQimenClassicalAnalysis({
      palaces: [{ ...baseCat, isTuanKhong: true, isMaTinh: true }],
    }).palaces[0]!;
    expect(catVoid.tuanKhongEffect).toBe('cat-khong-bat-cat');
    expect(catVoid.score).toBeLessThan(catNormal.score);
    expect(catMaXungKhong.isMaXungKhong).toBe(true);
    expect(catMaXungKhong.tuanKhongEffect).toBe('ma-xung-khong');
    expect(catMaXungKhong.score).toBeGreaterThan(catVoid.score);
  });

  it('wires buildQimenClassicalAnalysis into MCP cast_qimen_chart structuredContent & Markdown while keeping required keys intact', async () => {
    const resNgu = await executeMcpTool('cast_qimen_chart', {
      date: '2026-06-19',
      time: '11:30',
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      intent: 'dam-phan',
    });
    expect(resNgu.isError).toBeUndefined();
    const sc = resNgu.structuredContent as Record<string, unknown>;
    expect(typeof sc.method).toBe('string');
    expect(typeof sc.dunType).toBe('string');
    expect(typeof sc.juNumber).toBe('number');
    expect(typeof sc.digest).toBe('string');
    expect(sc.intent).toBe('dam-phan');

    const analysis = sc.qimenAnalysis as ReturnType<typeof buildQimenClassicalAnalysis>;
    expect(analysis).toBeDefined();
    expect(Array.isArray(analysis.khacUngHighlights)).toBe(true);
    expect(Array.isArray(analysis.lucNghiKichHinh)).toBe(true);
    expect(analysis.bestDirections.length).toBeGreaterThanOrEqual(2);
    expect(analysis.structuralPatterns.isNguBatNgoThoi).toBe(true);

    const md = renderMcpToolMarkdown('cast_qimen_chart', sc);
    expect(md).toContain('Ngũ Bất Ngộ Thời');
    expect(md).toContain('Best Directions');
    expect(md).toContain('Khắc Ứng Highlights');

    // Also verify Cửu Độn surfaces via MCP on 2026-06-21 15:00
    const resCuuDon = await executeMcpTool('cast_qimen_chart', {
      date: '2026-06-21',
      time: '15:00',
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      intent: 'xuat-hanh',
    });
    expect(resCuuDon.isError).toBeUndefined();
    const scCuuDon = resCuuDon.structuredContent as Record<string, unknown>;
    const analysisCuuDon = scCuuDon.qimenAnalysis as ReturnType<typeof buildQimenClassicalAnalysis>;
    expect(analysisCuuDon.structuralPatterns.cuuDon.length).toBeGreaterThanOrEqual(2);
    expect(renderMcpToolMarkdown('cast_qimen_chart', scCuuDon)).toContain('Thiên Độn');
  });
});
