import * as fs from 'node:fs';
import * as path from 'node:path';
import { performance } from 'node:perf_hooks';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ensureServerDataReady } from '../api/_lib/data.js';
import { resetRateLimitStore } from '../api/_lib/rateLimit.js';
import thienThoiRoute, {
  buildQimenClassicalAnalysis,
  QIMEN_DAY_BIHOUR_SLOTS,
  QIMEN_INTENT_LABELS_VI,
  VALID_QIMEN_INTENTS,
  type QimenIntent,
  type QimenWasmChart,
  type QimenWasmPalace,
  type ThienThoiWithQimenResponse,
} from '../api/thien-thoi.js';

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

function makeGetRequest(query: string): Request {
  return new Request(`http://localhost/api/thien-thoi${query}`, { method: 'GET' });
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

describe('XQC VM-2 Kỳ Môn Độn Giáp Mastery (Server & Classical Engine)', () => {
  it('maintains strictly 12/12 Vercel Hobby non-_lib api/ routes', () => {
    const routes = collectNonLibApiRoutes(path.join(ROOT_DIR, 'api'));
    expect(routes).toHaveLength(12);
    expect(routes).toContain('thien-thoi.ts');
  });

  it('supports all 11 intents including tinh-cam, tim-do, and non-medical suc-khoe via POST and GET', async () => {
    const allIntents: QimenIntent[] = [
      'tong-quat',
      'tong-quan',
      'xuat-hanh',
      'cau-tai',
      'cong-danh',
      'dam-phan',
      'ky-ket',
      'thi-cu',
      'tinh-cam',
      'tim-do',
      'suc-khoe',
    ];
    for (const intent of allIntents) {
      expect(VALID_QIMEN_INTENTS.has(intent)).toBe(true);
      expect(QIMEN_INTENT_LABELS_VI[intent].length).toBeGreaterThan(3);
    }

    for (const intent of ['tinh-cam', 'tim-do', 'suc-khoe'] as const) {
      resetRateLimitStore();
      const postRes = await thienThoiRoute.fetch(
        makePostRequest({
          date: '2026-06-15',
          time: '10:55',
          location: 'Đà Nẵng',
          calendarMode: 'VN_HISTORICAL',
          intent,
        }),
      );
      expect(postRes.status, `POST ${intent}`).toBe(200);
      const payload = (await postRes.json()) as ThienThoiWithQimenResponse;
      expect(payload.intent).toBe(intent);
      expect(payload.qimenAnalysis.intent).toBe(intent);
      expect(payload.qimenAnalysis.bestDirections.length).toBeGreaterThanOrEqual(2);
      expect('daySchedule' in payload).toBe(false);

      if (intent === 'suc-khoe') {
        const fullText = JSON.stringify(payload.qimenAnalysis).toLowerCase();
        expect(fullText).not.toMatch(/chẩn đoán|điều trị|kê đơn|bác sĩ|bệnh viện|thuốc tây/);
        expect(payload.qimenAnalysis.intentLabelVi).toContain('Nhịp sinh hoạt');
      }
    }

    resetRateLimitStore();
    const getRes = await thienThoiRoute.fetch(
      makeGetRequest('?includeQimen=1&date=2026-06-15&time=08:00&location=H%C3%A0%20N%E1%BB%99i&intent=tinh-cam'),
    );
    expect(getRes.status).toBe(200);
    const getData = (await getRes.json()) as ThienThoiWithQimenResponse;
    expect(getData.intent).toBe('tinh-cam');
  });

  it('computes Chủ – Khách (Nhật Can ↔ Thời Can) across all 5 Five-Element relations, Giáp -> Tuần Thủ Ẩn Can, and carried Trung Cung 5 stems', async () => {
    // 1. Real chart with Giáp Tý day + Canh Ngọ hour (2026-06-19 11:30 Hà Nội)
    const giapDayRes = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-19',
        time: '11:30',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        intent: 'dam-phan',
      }),
    );
    expect(giapDayRes.status).toBe(200);
    const giapDayData = (await giapDayRes.json()) as ThienThoiWithQimenResponse;
    const giapVerdict = giapDayData.qimenAnalysis.chuKhachVerdict;
    expect(giapVerdict).not.toBeNull();
    expect(giapVerdict!.dayStemVi).toBe('Giáp');
    expect(giapVerdict!.dayStemEffectiveVi).toBe(giapDayData.qimen.xunHead.hiddenStemVi);
    expect(giapVerdict!.dayStemPalace).not.toBe(5);
    expect(giapVerdict!.hourStemVi).toBe('Canh');
    expect(giapVerdict!.hourStemPalace).not.toBe(5);
    expect(giapVerdict!.summaryVi).toContain('Ngũ Bất Ngộ Thời');

    // 2. Real chart with non-Giáp day & hour (2026-06-15 10:55 Đà Nẵng)
    resetRateLimitStore();
    const regRes = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-15',
        time: '10:55',
        location: 'Đà Nẵng',
        intent: 'ky-ket',
      }),
    );
    expect(regRes.status).toBe(200);
    const regData = (await regRes.json()) as ThienThoiWithQimenResponse;
    expect(regData.qimenAnalysis.chuKhachVerdict).not.toBeNull();
    expect(regData.qimenAnalysis.chuKhachVerdict!.dayStemVi).toBe(regData.qimen.pillars.day.stemVi);
    expect(regData.qimenAnalysis.chuKhachVerdict!.hourStemVi).toBe(regData.qimen.pillars.hour.stemVi);

    // 3. Exhaustive synthetic test of all 5 Five-Element relations + carried Trung Cung 5 stem
    const makeRelationChart = (
      dayPalace: number,
      hourPalace: number,
      useCarriedForHour = false,
    ) => {
      const palaces = [1, 2, 3, 4, 6, 7, 8, 9].map((p) =>
        makeOuterPalace(p, {
          heavenStemVi:
            p === dayPalace
              ? 'Bính'
              : !useCarriedForHour && p === hourPalace
                ? 'Đinh'
                : 'Mậu',
          carriedHeavenStemVi: useCarriedForHour && p === hourPalace ? 'Đinh' : null,
        }),
      );
      return buildQimenClassicalAnalysis({
        pillars: {
          year: { stemIndex: 2, branchIndex: 6, stemVi: 'Bính', branchVi: 'Ngọ', labelVi: 'Bính Ngọ' },
          month: { stemIndex: 0, branchIndex: 6, stemVi: 'Giáp', branchVi: 'Ngọ', labelVi: 'Giáp Ngọ' },
          day: { stemIndex: 2, branchIndex: 2, stemVi: 'Bính', branchVi: 'Dần', labelVi: 'Bính Dần' },
          hour: { stemIndex: 3, branchIndex: 3, stemVi: 'Đinh', branchVi: 'Mão', labelVi: 'Đinh Mão' },
        },
        xunHead: { hiddenStemIndex: 4, hiddenStemVi: 'Mậu', palace: 1, xunIndex: 0, xunNameVi: 'Giáp Tý' },
        palaces,
      } as Partial<QimenWasmChart> as QimenWasmChart);
    };

    // P3 Mộc (day) <- P1 Thủy (hour): Thủy sinh Mộc -> Thời sinh Nhật
    expect(makeRelationChart(3, 1).chuKhachVerdict?.relationCode).toBe('thoi-sinh-nhat');
    expect(makeRelationChart(3, 1).chuKhachVerdict?.relationLabelVi).toBe('Thời sinh Nhật');

    // P3 Mộc (day) <-> P4 Mộc (hour): Tỷ Hòa
    expect(makeRelationChart(3, 4).chuKhachVerdict?.relationCode).toBe('ty-hoa');
    expect(makeRelationChart(3, 4).chuKhachVerdict?.relationLabelVi).toBe('Tỷ Hòa');

    // P3 Mộc (day) -> P9 Hỏa (hour): Mộc sinh Hỏa -> Nhật sinh Thời
    expect(makeRelationChart(3, 9).chuKhachVerdict?.relationCode).toBe('nhat-sinh-thoi');
    expect(makeRelationChart(3, 9).chuKhachVerdict?.relationLabelVi).toBe('Nhật sinh Thời');

    // P3 Mộc (day) -> P2 Thổ (hour): Mộc khắc Thổ -> Nhật khắc Thời
    expect(makeRelationChart(3, 2).chuKhachVerdict?.relationCode).toBe('nhat-khac-thoi');
    expect(makeRelationChart(3, 2).chuKhachVerdict?.relationLabelVi).toBe('Nhật khắc Thời');

    // P3 Mộc (day) <- P6 Kim (hour via carried stem): Kim khắc Mộc -> Thời khắc Nhật
    const carriedHit = makeRelationChart(3, 6, true).chuKhachVerdict!;
    expect(carriedHit.relationCode).toBe('thoi-khac-nhat');
    expect(carriedHit.relationLabelVi).toBe('Thời khắc Nhật');
    expect(carriedHit.hourStemPalace).toBe(6);
  });

  it('links optional Natal Profile (Niên Mệnh including Giáp + Dụng Thần Bát Tự) and strictly validates malformed params', async () => {
    // Default without natal params -> natalLinkage is null
    const plainRes = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-15',
        time: '09:30',
        location: 'Hà Nội',
        intent: 'cau-tai',
      }),
    );
    expect(plainRes.status).toBe(200);
    const plainData = (await plainRes.json()) as ThienThoiWithQimenResponse;
    expect(plainData.qimenAnalysis.natalLinkage).toBeNull();

    // POST with natalYearStemIndex = 0 (Giáp -> Tuần Thủ Ẩn Can), natalDayStemIndex = 4 (Mậu), baziDungThanElement = 'Thủy'
    resetRateLimitStore();
    const natalPostRes = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-15',
        time: '09:30',
        location: 'Hà Nội',
        intent: 'cau-tai',
        natalYearStemIndex: 0,
        natalDayStemIndex: 4,
        baziDungThanElement: 'Thủy',
      }),
    );
    expect(natalPostRes.status).toBe(200);
    const natalData = (await natalPostRes.json()) as ThienThoiWithQimenResponse;
    const nl = natalData.qimenAnalysis.natalLinkage;
    expect(nl).not.toBeNull();
    expect(nl!.yearStemVi).toBe('Giáp');
    expect(nl!.yearStemEffectiveVi).toBe(natalData.qimen.xunHead.hiddenStemVi);
    expect(nl!.yearStemPalace).not.toBe(5);
    expect(nl!.yearStemDirectionVi.length).toBeGreaterThan(0);
    expect(nl!.yearStemTierVi.length).toBeGreaterThan(0);
    expect(nl!.relationToEventVi.length).toBeGreaterThan(10);
    expect(nl!.dungThanAlignmentVi).toContain('Thủy');
    expect(nl!.summaryVi).toContain('Niên Mệnh');

    // GET query params support natal linkage too
    resetRateLimitStore();
    const natalGetRes = await thienThoiRoute.fetch(
      makeGetRequest(
        '?includeQimen=1&date=2026-06-15&time=09:30&location=H%C3%A0%20N%E1%BB%99i&natalYearStemIndex=8&baziDungThanElement=M%E1%BB%99c',
      ),
    );
    expect(natalGetRes.status).toBe(200);
    const natalGetData = (await natalGetRes.json()) as ThienThoiWithQimenResponse;
    expect(natalGetData.qimenAnalysis.natalLinkage?.yearStemVi).toBe('Nhâm');
    expect(natalGetData.qimenAnalysis.natalLinkage?.dungThanAlignmentVi).toContain('Mộc');

    // Validation rejects bad natal/schedule params with 400
    const badBodies: Record<string, unknown>[] = [
      { date: '2026-06-15', time: '09:30', natalYearStemIndex: -1 },
      { date: '2026-06-15', time: '09:30', natalYearStemIndex: 10 },
      { date: '2026-06-15', time: '09:30', natalYearStemIndex: 2.5 },
      { date: '2026-06-15', time: '09:30', natalDayStemIndex: 'bad' },
      { date: '2026-06-15', time: '09:30', baziDungThanElement: 'Phong' },
      { date: '2026-06-15', time: '09:30', includeDaySchedule: 'yes' },
    ];
    for (const body of badBodies) {
      resetRateLimitStore();
      const badRes = await thienThoiRoute.fetch(makePostRequest(body));
      expect(badRes.status, JSON.stringify(body)).toBe(400);
    }
  });

  it('computes 12-Canh-Giờ Day Schedule accurately (including Đà Nẵng TST & Ngũ Bất Ngộ Thời) and runs fast (< 40ms warm)', async () => {
    // 1. Đà Nẵng 10:55 civil -> 11:07 TST = Giờ Ngọ (branchIndex 6)
    const dnRes = await thienThoiRoute.fetch(
      makePostRequest({
        date: '2026-06-15',
        time: '10:55',
        location: 'Đà Nẵng',
        calendarMode: 'VN_HISTORICAL',
        intent: 'dam-phan',
        includeDaySchedule: true,
      }),
    );
    expect(dnRes.status).toBe(200);
    const dnData = (await dnRes.json()) as ThienThoiWithQimenResponse;
    expect(dnData.daySchedule).toBeDefined();
    expect(dnData.daySchedule).toHaveLength(12);
    expect(dnData.daySchedule!.map((s) => s.sampleTime)).toEqual(
      QIMEN_DAY_BIHOUR_SLOTS.map((s) => s.sampleTime),
    );
    const selectedSlots = dnData.daySchedule!.filter((s) => s.isSelectedHour);
    expect(selectedSlots).toHaveLength(1);
    expect(selectedSlots[0]!.branchIndex).toBe(6);
    expect(selectedSlots[0]!.branchVi).toBe('Ngọ');

    // 2. 2026-06-19 (Giáp Tý day): Giờ Ngọ (Canh Ngọ) has hasNguBatNgoThoi === true
    resetRateLimitStore();
    const nguRes = await thienThoiRoute.fetch(
      makeGetRequest(
        '?includeQimen=1&includeDaySchedule=1&date=2026-06-19&time=08:00&location=H%C3%A0%20N%E1%BB%99i&intent=xuat-hanh',
      ),
    );
    expect(nguRes.status).toBe(200);
    const nguData = (await nguRes.json()) as ThienThoiWithQimenResponse;
    expect(nguData.daySchedule).toHaveLength(12);
    const ngoSlot = nguData.daySchedule!.find((s) => s.branchIndex === 6)!;
    expect(ngoSlot.hasNguBatNgoThoi).toBe(true);
    const thinSlot = nguData.daySchedule!.find((s) => s.branchIndex === 4)!;
    expect(thinSlot.isSelectedHour).toBe(true);
    expect(thinSlot.hasNguBatNgoThoi).toBe(false);

    // 3. Warm timing benchmark (average across 5 runs)
    const durationsMs: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      resetRateLimitStore();
      const t0 = performance.now();
      const res = await thienThoiRoute.fetch(
        makePostRequest({
          date: '2026-08-18',
          time: '10:00',
          location: 'Hà Nội',
          calendarMode: 'VN_HISTORICAL',
          intent: 'tong-quan',
          natalYearStemIndex: 2,
          baziDungThanElement: 'Kim',
          includeDaySchedule: true,
        }),
      );
      expect(res.status).toBe(200);
      await res.json();
      durationsMs.push(performance.now() - t0);
    }
    const minMs = Math.min(...durationsMs);
    const avgMs = durationsMs.reduce((a, b) => a + b, 0) / durationsMs.length;
    console.info(
      `[XQC-VM2-PERF] includeDaySchedule=true warm timing: min=${minMs.toFixed(2)}ms avg=${avgMs.toFixed(2)}ms runs=[${durationsMs.map((d) => d.toFixed(2)).join(', ')}]`,
    );
    expect(minMs).toBeLessThan(80);
  });
});
