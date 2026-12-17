import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getSovanaWasmEngine, type NormalizedBirthTemporal } from 'sovana-geo-time';
import { compileChartIR, type ZiweiDinhTapHitIR, type ZiweiDinhTapReportIR } from 'sovana-kernel';
import type { SolverReportIR } from 'sovana-solver';
import trachNhatRoute from '../../api/trach-nhat.js';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import { buildExpertReport } from '../../api/_lib/expertSynthesis.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { resolveChartTime } from '../../api/_lib/readingHour.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const VALID_TRACH_NHAT_BODY = {
  startDate: '2026-06-01',
  endDate: '2026-06-03',
  activity: 'khai-truong',
  location: 'Hà Nội',
};

function makeTrachNhatReq(body: unknown): Request {
  return new Request('http://localhost/api/trach-nhat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const SAMPLE_BIRTH_INPUT: ValidatedBirthInput = {
  id: 'gen9-sec-test',
  fullName: 'Nguyễn Minh Quân',
  gender: 'male',
  year: 1995,
  month: 6,
  day: 15,
  hour: 10,
  minute: 30,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  timeMode: 'civil',
  birthLocation: 'Hà Nội',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  hourCertaintyMode: 'EXACT_TIME',
  birthTimeWindow: 'SANG',
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
  careerCategory: 'general',
};

function makeDinhTapHit(overrides: Partial<ZiweiDinhTapHitIR> = {}): ZiweiDinhTapHitIR {
  return {
    id: 'DT-TEST',
    no: 1,
    nameVi: 'Khô Mộc Phùng Xuân',
    hanziOriginal: '枯木逢春',
    classicalNote: 'Toàn Thư Quyển 1 · Mệnh suy hạn hảo',
    status: 'verified',
    unit: 'DAI_HAN',
    polarity: 'CAT',
    startAge: 25,
    endAge: 34,
    startYear: 2019,
    endYear: 2028,
    palaceBranch: 2,
    palaceBranchVi: 'Dần',
    palaceName: 'Quan Lộc',
    detailVi: 'Đại hạn gặp cát địa giúp củng cố sự nghiệp và nền tảng tài chính.',
    adviceVi: 'Tập trung trau dồi chuyên môn và mở rộng hợp tác vững chắc.',
    ...overrides,
  };
}

describe('Gen-9 Security A+ P2 Hardening', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    vi.restoreAllMocks();
  });

  describe('api/trach-nhat.ts anchored safe validation error scrubbing', () => {
    it('scrubs unsafe, secret, stack, newline, arbitrary, and oversized RangeError strings to generic 400 fallback', async () => {
      const unsafeRangeErrors: Array<[string, RangeError]> = [
        ['env secret token', new RangeError('RECT_TOKEN_SECRET must be configured in env')],
        ['generic secret suffix', new RangeError('Invalid location string: CUSTOM_API_KEY leaked')],
        ['WASM panic + stack', new RangeError('WASM panicked at findAuspiciousDates (node_modules/pkg/x.js:12:4)')],
        ['newline injection', new RangeError('Invalid location string\nSecond line stack leak')],
        ['control character', new RangeError('Invalid location string\u0007bell')],
        ['arbitrary JS RangeError', new RangeError('Maximum call stack size exceeded')],
        ['oversized anchored message', new RangeError(`Unable to resolve Vietnam location: ${'x'.repeat(250)}`)],
      ];

      for (const [label, err] of unsafeRangeErrors) {
        resetRateLimitStore();
        const wasmEngine = getSovanaWasmEngine();
        const spy = vi.spyOn(wasmEngine, 'findAuspiciousDates').mockImplementationOnce(() => {
          throw err;
        });

        const res = await trachNhatRoute.fetch(makeTrachNhatReq(VALID_TRACH_NHAT_BODY));
        spy.mockRestore();

        expect(res.status, label).toBe(400);
        const json = (await res.json()) as { error?: { code?: string; message?: string } };
        expect(json.error?.code, label).toBe('VALIDATION_ERROR');
        expect(json.error?.message, label).toBe('Yêu cầu Trạch Nhật không hợp lệ.');
        expect(json.error?.message).not.toContain('RECT_TOKEN_SECRET');
        expect(json.error?.message).not.toContain('CUSTOM_API_KEY');
        expect(json.error?.message).not.toContain('WASM');
        expect(json.error?.message).not.toContain('Second line');
        expect(json.error?.message).not.toContain('Maximum call stack');
      }
    });

    it('blocks unsafe, unanchored, or system-coded Error throws with generic 500 and scrubs oversized anchored Error to 400 fallback', async () => {
      const internalErrors: Array<[string, Error]> = [
        ['unanchored prefix after secret', new Error('RECT_TOKEN_SECRET: Unknown electional activity')],
        ['WASM panic with prefix', new Error('WASM panicked: Unable to resolve Vietnam location at run (a.js:1:1)')],
        ['anchored prefix with newline', new Error('Unknown electional activity: test\nstack trace')],
        ['anchored prefix with stack frame', new Error('Invalid calendarMode: bad at eval (file.js:9:3)')],
        ['system error code on RangeError', Object.assign(new RangeError('Invalid location string'), { code: 'ENOENT' })],
        ['TypeError masquerading with safe prefix', new TypeError('Invalid location string')],
      ];

      for (const [label, err] of internalErrors) {
        resetRateLimitStore();
        const wasmEngine = getSovanaWasmEngine();
        const spy = vi.spyOn(wasmEngine, 'findAuspiciousDates').mockImplementationOnce(() => {
          throw err;
        });

        const res = await trachNhatRoute.fetch(makeTrachNhatReq(VALID_TRACH_NHAT_BODY));
        spy.mockRestore();

        expect(res.status, label).toBe(500);
        const json = (await res.json()) as { error?: { code?: string; message?: string } };
        expect(json.error?.code, label).toBe('INTERNAL_ERROR');
        expect(json.error?.message, label).toBe('Không thể tính toán lịch Trạch Nhật từ dữ liệu đầu vào.');
        expect(json.error?.message).not.toContain('RECT_TOKEN_SECRET');
        expect(json.error?.message).not.toContain('WASM');
        expect(json.error?.message).not.toContain('stack trace');
      }

      // Oversized anchored Error (> 240 chars) falls back to generic 400 validation message
      resetRateLimitStore();
      const wasmEngine = getSovanaWasmEngine();
      const oversizedSpy = vi.spyOn(wasmEngine, 'findAuspiciousDates').mockImplementationOnce(() => {
        throw new Error(`Unknown electional activity: '${'a'.repeat(250)}'`);
      });
      const oversizedRes = await trachNhatRoute.fetch(makeTrachNhatReq(VALID_TRACH_NHAT_BODY));
      oversizedSpy.mockRestore();

      expect(oversizedRes.status).toBe(400);
      const oversizedJson = (await oversizedRes.json()) as { error?: { code?: string; message?: string } };
      expect(oversizedJson.error?.code).toBe('VALIDATION_ERROR');
      expect(oversizedJson.error?.message).toBe('Yêu cầu Trạch Nhật không hợp lệ.');
    });

    it('preserves legitimate anchored safe validation errors verbatim as 400 VALIDATION_ERROR', async () => {
      const safeErrors: Array<[string, Error]> = [
        ['RangeError location string', new RangeError('Invalid location string')],
        [
          'RangeError WGS-84 coordinates',
          new RangeError('Location coordinates must be finite WGS-84 numbers (lat in [-90, 90], lon in [-180, 180])'),
        ],
        ['RangeError startDate format', new RangeError("Field 'startDate' must match YYYY-MM-DD, got '2026/06/01'")],
        ['Error Vietnam location', new Error("Unable to resolve Vietnam location: 'Atlantis'")],
        ['Error unknown activity', new Error("Unknown electional activity: 'unknown-ritual'")],
        ['Error invalid calendarMode', new Error("Invalid calendarMode: 'MARS'")],
      ];

      for (const [label, err] of safeErrors) {
        resetRateLimitStore();
        const wasmEngine = getSovanaWasmEngine();
        const spy = vi.spyOn(wasmEngine, 'findAuspiciousDates').mockImplementationOnce(() => {
          throw err;
        });

        const res = await trachNhatRoute.fetch(makeTrachNhatReq(VALID_TRACH_NHAT_BODY));
        spy.mockRestore();

        expect(res.status, label).toBe(400);
        const json = (await res.json()) as { error?: { code?: string; message?: string } };
        expect(json.error?.code, label).toBe('VALIDATION_ERROR');
        expect(json.error?.message, label).toBe(err.message);
      }
    });
  });

  describe('api/_lib/expertSynthesis.ts dinhTapCitations clinical/organ-disease guard', () => {
    function buildSynthesisFixture() {
      const { effectiveTemporal } = resolveChartTime(SAMPLE_BIRTH_INPUT, null, false);
      const chart = compileChartIR({
        temporal: effectiveTemporal,
        gender: SAMPLE_BIRTH_INPUT.gender,
        targetYear: SAMPLE_BIRTH_INPUT.targetYear,
      });
      const kbRuleMap = new Map(getKbRules().map((r) => [r.id, r]));
      const emptySolverReport = {
        nodes: [],
        conflicts: [],
        sha256: '0'.repeat(64),
      } as unknown as SolverReportIR;

      return {
        temporal: effectiveTemporal as NormalizedBirthTemporal,
        chart,
        kbRuleMap,
        solverReport: emptySolverReport,
      };
    }

    it('filters organ/disease and II.11 claims across all Dinh Tap hit text fields while preserving benign classical citations', () => {
      const fixture = buildSynthesisFixture();
      const dinhTap: ZiweiDinhTapReportIR = {
        targetYear: 2026,
        targetAge: 32,
        activeHits: [],
        allHits: [
          makeDinhTapHit({
            id: 'DT-MED-DETAIL',
            nameVi: 'Hạn Mộc Khắc Thổ',
            detailVi: 'Đại hạn dễ gặp biến động tim mạch và huyết áp tăng cao.',
          }),
          makeDinhTapHit({
            id: 'DT-MED-ADVICE',
            nameVi: 'Hạn Song Sát',
            adviceVi: 'Nên đi khám sức khỏe định kỳ và tầm soát ung thư sớm.',
          }),
          makeDinhTapHit({
            id: 'DT-MED-NOTE',
            nameVi: 'Hạn Tật Ách',
            classicalNote: 'Tân Biên mục II.11 luận tật ách',
          }),
          makeDinhTapHit({
            id: 'DT-MED-NAME',
            nameVi: 'Biến động dạ dày tuổi trung niên',
            detailVi: 'Cần giữ nếp sinh hoạt ổn định trong đại hạn.',
          }),
          makeDinhTapHit({
            id: 'DT-SAFE-1',
            nameVi: 'Khô Mộc Phùng Xuân',
            classicalNote: 'Toàn Thư Quyển 1 · Mệnh suy hạn hảo',
            detailVi: 'Đại hạn gặp cát địa giúp củng cố sự nghiệp và uy tín.',
          }),
          makeDinhTapHit({
            id: 'DT-SAFE-2',
            nameVi: 'Trúc La Tam Hạn',
            classicalNote: 'Toàn Thư Quyển 1 · Sát Phá Tham đồng hội',
            detailVi: 'Bước ngoặt chuyển đổi cấu trúc công việc theo chu kỳ 10 năm.',
          }),
        ],
      };

      const report = buildExpertReport({
        input: SAMPLE_BIRTH_INPUT,
        temporal: fixture.temporal,
        chart: fixture.chart,
        activeSheetIr: fixture.chart.ziweiNamPhai,
        menhCucRelationVi: 'Cục sinh Mệnh',
        dinhTap,
        solverReport: fixture.solverReport,
        kbRuleMap: fixture.kbRuleMap,
      });

      const ch6 = report.chapters.find((c) => c.id === 'van-han');
      expect(ch6).toBeDefined();
      const citations = ch6!.layer2Evidence.classicalCitations;
      expect(citations).toHaveLength(2);
      expect(citations.every((c) => c.kind === 'dinh_tap')).toBe(true);
      expect(citations[0]!.quoteVi).toContain('Khô Mộc Phùng Xuân');
      expect(citations[1]!.quoteVi).toContain('Trúc La Tam Hạn');

      const serialized = JSON.stringify(citations);
      expect(serialized).not.toMatch(/tim mạch|huyết áp|ung thư|khám sức khỏe định kỳ|dạ dày|II\.11/i);
    });

    it('falls back cleanly to benign classical axiom when all Dinh Tap hits are filtered out', () => {
      const fixture = buildSynthesisFixture();
      const dinhTap: ZiweiDinhTapReportIR = {
        targetYear: 2026,
        targetAge: 32,
        activeHits: [],
        allHits: [
          makeDinhTapHit({
            id: 'DT-MED-ONLY',
            nameVi: 'Hạn Hỏa Phá Kim',
            detailVi: 'Cảnh báo vấn đề hô hấp và phẫu thuật tiểu phẫu.',
          }),
        ],
      };

      const report = buildExpertReport({
        input: SAMPLE_BIRTH_INPUT,
        temporal: fixture.temporal,
        chart: fixture.chart,
        activeSheetIr: fixture.chart.ziweiNamPhai,
        menhCucRelationVi: 'Cục sinh Mệnh',
        dinhTap,
        solverReport: fixture.solverReport,
        kbRuleMap: fixture.kbRuleMap,
      });

      const ch6 = report.chapters.find((c) => c.id === 'van-han');
      expect(ch6).toBeDefined();
      const citations = ch6!.layer2Evidence.classicalCitations;
      expect(citations).toHaveLength(1);
      expect(citations[0]!.kind).toBe('classical_axiom');
      expect(JSON.stringify(citations)).not.toMatch(/hô hấp|phẫu thuật|tiểu phẫu/i);
    });
  });
});
