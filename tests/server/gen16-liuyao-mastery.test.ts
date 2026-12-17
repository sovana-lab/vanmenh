import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcp/registry.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  HOA_THOAI_PAIRS,
  HOA_TIEN_PAIRS,
  classifyHoaTienThoai,
  classifyHoiDau,
  computeDungThanDynamics,
  computeTamHopCuc,
  synthesizeUngKy,
  type LiuyaoDiagnosticsChartInput,
  type LiuyaoLineDiagnosticInput,
} from '../../shared/engine/rules/liuyaoDiagnostics.js';

// 2026-06-15 10:30 UTC+7 (synthetic inquiry instant — zero PII)
const INQUIRY_2026_06_15_1030_MS = Date.parse('2026-06-15T03:30:00Z');

function makeSyntheticBundleBody(overrides: Record<string, unknown> = {}) {
  return {
    birthInput: {
      name: 'Nguyễn Kiểm Thử Gen16C',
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
      birthTimeMode: 'EXACT_TIME',
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    inquiryNowMs: INQUIRY_2026_06_15_1030_MS,
    includeXray: false,
    ...overrides,
  };
}

async function postBundle(body: Record<string, unknown>) {
  resetRateLimitStore();
  const res = await handleChartBundleRequest(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
  const raw = await res.text();
  return {
    status: res.status,
    bytes: Buffer.byteLength(raw, 'utf8'),
    json: JSON.parse(raw) as Record<string, any>,
  };
}

function makeLine(
  lineNumber: number,
  branchVi: string,
  elementVi: string,
  relativeVi: string,
  overrides: Partial<LiuyaoLineDiagnosticInput> = {},
): LiuyaoLineDiagnosticInput {
  return {
    lineNumber,
    branchVi,
    elementVi,
    relativeVi,
    isMoving: false,
    seasonStrength: 'Tướng',
    tuanKhongKind: 'NONE',
    nguyetPhaStatus: 'NONE',
    isAmDong: false,
    isNhatPha: false,
    isDongTan: false,
    transformationTags: [],
    ...overrides,
  };
}

describe('Gen-16C Lục Hào Classical Mastery (Wire Un-Strip, Pure-TS Diagnostics, MCP & Budget)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('un-strips hexagramDiagnostics & dungThanAnalysis on /api/chart/bundle with includeXray: false for [9,8,9,8,9,8] on 2026-06-15 10:30', async () => {
    const { status, json } = await postBundle(
      makeSyntheticBundleBody({
        customCoinLines: [9, 8, 9, 8, 9, 8],
        includeXray: false,
      }),
    );
    expect(status).toBe(200);
    const ly = json.liuyao;
    expect(ly).toBeDefined();
    expect(ly.primaryNameVi).toBe('Thủy Hỏa Ký Tế');
    expect(ly.transformedNameVi).toBe('Thuần Khôn');

    // hexagramDiagnostics ALWAYS present even when includeXray: false
    expect(ly.hexagramDiagnostics).toBeDefined();
    expect(ly.hexagramDiagnostics.summaryTags).toContain('HOA_LUC_XUNG');
    expect(ly.hexagramDiagnostics.transformedStructuralMode).toBe('LUC_XUNG');

    // dungThanAnalysis ALWAYS present even when includeXray: false
    expect(ly.dungThanAnalysis).toBeDefined();
    expect(ly.dungThanAnalysis.effectiveTargetVi).toBe('Thế');
    expect(ly.dungThanAnalysis.dungThanSource).toBe('HEXAGRAM_LINE');

    // Inner trigram 1+3 (Mão, Hợi) + transformed branch (Mùi) forms Hợi–Mão–Mùi Mộc Cục
    expect(ly.tamHopCuc).toBeDefined();
    expect(ly.tamHopCuc.hasTamHop).toBe(true);
    expect(ly.tamHopCuc.primary.code).toBe('MOC_CUC');
    expect(ly.tamHopCuc.primary.formationType).toBe('INNER_OUTER_TRANSFORMED');

    // dungThanDynamics & ungKy attached
    expect(ly.dungThanDynamics).toBeDefined();
    expect(ly.dungThanDynamics.dungThan.lines.length).toBeGreaterThan(0);
    expect(ly.ungKy).toBeDefined();
    expect(ly.ungKy.cues.length).toBeGreaterThan(0);
    expect(ly.ungKy.methodologyNoteVi).toContain('không mang tính định mệnh');
  });

  it('retains structured Line 1 phucThanDetails on [8,8,8,7,7,7] (Thiên Địa Bĩ, focusRelative: Tử Tôn) on both /api/chart/bundle and MCP cast_liuyao_iching', async () => {
    const { status, json } = await postBundle(
      makeSyntheticBundleBody({
        customCoinLines: [8, 8, 8, 7, 7, 7],
        focusRelative: 'Tử Tôn',
        includeXray: false,
      }),
    );
    expect(status).toBe(200);
    const ly = json.liuyao;
    expect(ly.primaryNameVi).toBe('Thiên Địa Bĩ');
    expect(ly.dungThanAnalysis.focusRelative).toBe('Tử Tôn');
    expect(ly.dungThanAnalysis.dungThanSource).toBe('PHUC_THAN');
    expect(ly.dungThanAnalysis.primaryDungThanLine).toBe(1);
    expect(ly.hexagramDiagnostics.summaryTags).toEqual(
      expect.arrayContaining(['QUE_LUC_HOP', 'TINH_QUAI']),
    );

    const line1 = ly.linesBottomToTop.find((l: { lineNumber: number }) => l.lineNumber === 1);
    expect(line1).toBeDefined();
    // Backwards-compatible string preserved
    expect(line1.phucThanVi).toContain('Tử Tôn');
    // Structured phucThanDetails preserved
    expect(line1.phucThanDetails).toMatchObject({
      missingRelativeVi: 'Tử Tôn',
      branchVi: 'Tý',
      status: 'VO_DUNG',
      phiSinhPhuc: false,
      phiKhacPhuc: true,
      phucKhacPhi: false,
      phiBlocksPhuc: true,
      phiThanBranchVi: 'Mùi',
      phiThanRelativeVi: 'Phụ Mẫu',
    });
    expect(line1.phucThanDetails.reasonsVi.length).toBeGreaterThan(0);

    // Ứng Kỳ contains a PHUC_THAN cue referencing Tý (Trị Nhật) & Sửu (Xung Phi Mùi)
    const phucCue = ly.ungKy.cues.find((c: { mechanism: string }) => c.mechanism === 'PHUC_THAN');
    expect(phucCue).toBeDefined();
    expect(phucCue.triggerBranchesVi).toEqual(expect.arrayContaining(['Tý', 'Sửu']));

    // MCP cast_liuyao_iching parity with focusRelative: 'Tử Tôn'
    const mcpRes = await executeMcpTool('cast_liuyao_iching', {
      question: 'Kiểm tra Phục Thần Tử Tôn quẻ Thiên Địa Bĩ',
      timestamp: '2026-06-15T03:30:00Z',
      coins: [8, 8, 8, 7, 7, 7],
      focusRelative: 'Tử Tôn',
    });
    expect(mcpRes.ok).toBe(true);
    if (!mcpRes.ok) return;

    const toolDef = REMOTE_MCP_TOOLS.find((t) => t.name === 'cast_liuyao_iching')!;
    for (const reqKey of toolDef.outputSchema.required ?? []) {
      expect(mcpRes.structuredContent[reqKey]).toBeDefined();
    }

    const sc = mcpRes.structuredContent as Record<string, any>;
    expect(sc.primaryHexagram).toBe('Thiên Địa Bĩ');
    expect(sc.hexagramDiagnostics.summaryTags).toEqual(
      expect.arrayContaining(['QUE_LUC_HOP', 'TINH_QUAI']),
    );
    expect(sc.dungThanAnalysis).toMatchObject({
      focusRelative: 'Tử Tôn',
      dungThanSource: 'PHUC_THAN',
      primaryDungThanLine: 1,
    });
    expect(sc.tamHopCuc).toBeDefined();
    expect(sc.dungThanDynamics).toBeDefined();
    expect(sc.ungKy.cues.length).toBeGreaterThan(0);

    const mcpLine1 = sc.lines.find((l: { line: number }) => l.line === 1);
    expect(mcpLine1).toMatchObject({
      line: 1,
      seasonStrength: expect.any(String),
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      isAmDong: false,
      isNhatPha: false,
      isDongTan: false,
      transformationTags: [],
      hiddenSpirit: expect.stringContaining('Tử Tôn'),
      phucThan: {
        status: 'VO_DUNG',
        phiKhacPhuc: true,
        phiBlocksPhuc: true,
        phiThanBranchVi: 'Mùi',
        phiThanRelativeVi: 'Phụ Mẫu',
      },
    });
    expect(mcpLine1.phucThan.reasonsVi.length).toBeGreaterThan(0);

    // Reject invalid focusRelative cleanly
    const badFocus = await executeMcpTool('cast_liuyao_iching', {
      question: 'Invalid focus test',
      timestamp: '2026-06-15T03:30:00Z',
      coins: [8, 8, 8, 7, 7, 7],
      focusRelative: 'InvalidRole',
    });
    expect(badFocus.ok).toBe(false);
  });

  it('detects full 3-moving Thân–Tý–Thìn Thủy Cục, Tham Sinh Vong Khắc, and grounded Ứng Kỳ on [9,8,6,6,7,8] (Thủy Lôi Truân)', async () => {
    const { status, json } = await postBundle(
      makeSyntheticBundleBody({
        customCoinLines: [9, 8, 6, 6, 7, 8],
        includeXray: false,
      }),
    );
    expect(status).toBe(200);
    const ly = json.liuyao;
    expect(ly.primaryNameVi).toBe('Thủy Lôi Truân');
    expect(ly.movingLines).toEqual([1, 3, 4]);

    // Full 3-moving Tam Hợp Cục: Thân–Tý–Thìn Thủy Cục
    expect(ly.tamHopCuc.hasTamHop).toBe(true);
    expect(ly.tamHopCuc.primary).toMatchObject({
      code: 'THUY_CUC',
      trioLabelVi: 'Thân–Tý–Thìn',
      bureauNameVi: 'Thủy Cục',
      elementVi: 'Thủy',
      status: 'COMPLETE',
      formationType: 'FULL_THREE_MOVING',
      missingBranchVi: null,
    });

    // Dynamics locate Dụng/Nguyên/Kỵ/Cừu Thần and detect Tam Hợp sinh Dụng
    const interactionCodes = ly.dungThanDynamics.interactions.map((i: { code: string }) => i.code);
    expect(interactionCodes).toContain('TAM_HOP_SINH_DUNG');
    expect(ly.dungThanDynamics.dungThan.lines[0]).toMatchObject({
      lineNumber: 2,
      branchVi: 'Dần',
      stateVi: 'Ám Động',
    });

    // Ứng Kỳ grounded in hexagram mechanics (Tam Hợp, Tuần Không, Nguyệt Phá, Nhập Mộ)
    const mechanisms = ly.ungKy.cues.map((c: { mechanism: string }) => c.mechanism);
    expect(mechanisms).toContain('TAM_HOP_THANH_CUC');
    expect(mechanisms).toContain('TUAN_KHONG');
    expect(mechanisms).toContain('NGUYET_PHA');
    expect(mechanisms).toContain('NHAP_MO');
    expect(ly.ungKy.keyBranchesVi.length).toBeGreaterThan(0);

    // Also verify pure-TS functions directly on lines
    const directTamHop = computeTamHopCuc(ly.linesBottomToTop);
    expect(directTamHop.primary?.code).toBe('THUY_CUC');
    expect(directTamHop.primary?.trioLabelVi).toBe('Thân–Tý–Thìn');
  });

  it('covers all 4 Tam Hợp bureaus, semi-bureaus, Hư Nhất Đãi Dụng, Hóa Tiến/Thoái tables, and classical interactions in pure TS', () => {
    // 1. All 4 full 3-moving bureaus
    const fourTrios: Array<[string, string, string, string]> = [
      ['Thân', 'Tý', 'Thìn', 'THUY_CUC'],
      ['Hợi', 'Mão', 'Mùi', 'MOC_CUC'],
      ['Dần', 'Ngọ', 'Tuất', 'HOA_CUC'],
      ['Tỵ', 'Dậu', 'Sửu', 'KIM_CUC'],
    ];
    for (const [b1, b2, b3, expectedCode] of fourTrios) {
      const lines = [
        makeLine(1, b1, 'Thủy', 'Huynh Đệ', { isMoving: true }),
        makeLine(2, 'Dần', 'Mộc', 'Tử Tôn'),
        makeLine(3, b2, 'Thủy', 'Huynh Đệ', { isMoving: true }),
        makeLine(4, b3, 'Thổ', 'Quan Quỷ', { isMoving: true }),
        makeLine(5, 'Ngọ', 'Hỏa', 'Thê Tài'),
        makeLine(6, 'Mão', 'Mộc', 'Tử Tôn'),
      ];
      const th = computeTamHopCuc(lines);
      expect(th.primary?.code).toBe(expectedCode);
      expect(th.primary?.formationType).toBe('FULL_THREE_MOVING');
    }

    // 2. Semi-bureau: 2 moving + 1 static
    const semiStatic = computeTamHopCuc([
      makeLine(1, 'Dần', 'Mộc', 'Phụ Mẫu', { isMoving: true }),
      makeLine(2, 'Tý', 'Thủy', 'Tử Tôn'),
      makeLine(3, 'Ngọ', 'Hỏa', 'Huynh Đệ', { isMoving: true }),
      makeLine(4, 'Tuất', 'Thổ', 'Thê Tài', { isMoving: false }),
      makeLine(5, 'Thân', 'Kim', 'Quan Quỷ'),
      makeLine(6, 'Hợi', 'Thủy', 'Tử Tôn'),
    ]);
    expect(semiStatic.primary).toMatchObject({
      code: 'HOA_CUC',
      status: 'SEMI',
      formationType: 'TWO_MOVING_ONE_STATIC',
      staticTriggerBranchVi: 'Tuất',
    });

    // 3. Semi-bureau: 2 moving + 1 Ám Động
    const semiAmDong = computeTamHopCuc([
      makeLine(1, 'Tỵ', 'Hỏa', 'Quan Quỷ', { isMoving: true }),
      makeLine(2, 'Dậu', 'Kim', 'Thê Tài', { isMoving: false, isAmDong: true }),
      makeLine(3, 'Sửu', 'Thổ', 'Phụ Mẫu', { isMoving: true }),
      makeLine(4, 'Dần', 'Mộc', 'Tử Tôn'),
      makeLine(5, 'Tý', 'Thủy', 'Huynh Đệ'),
      makeLine(6, 'Ngọ', 'Hỏa', 'Quan Quỷ'),
    ]);
    expect(semiAmDong.primary).toMatchObject({
      code: 'KIM_CUC',
      status: 'COMPLETE',
      formationType: 'TWO_MOVING_PLUS_AM_DONG',
    });

    // 4. Outer 4+6 moving + transformed branch bureau
    const outerTransformed = computeTamHopCuc([
      makeLine(1, 'Tý', 'Thủy', 'Huynh Đệ'),
      makeLine(2, 'Dần', 'Mộc', 'Tử Tôn'),
      makeLine(3, 'Thìn', 'Thổ', 'Quan Quỷ'),
      makeLine(4, 'Tỵ', 'Hỏa', 'Thê Tài', { isMoving: true, transformedBranchVi: 'Sửu' }),
      makeLine(5, 'Ngọ', 'Hỏa', 'Thê Tài'),
      makeLine(6, 'Dậu', 'Kim', 'Phụ Mẫu', { isMoving: true, transformedBranchVi: 'Mão' }),
    ]);
    expect(outerTransformed.primary).toMatchObject({
      code: 'KIM_CUC',
      status: 'COMPLETE',
      formationType: 'INNER_OUTER_TRANSFORMED',
    });

    // 5. Hư Nhất Đãi Dụng (2 active branches awaiting 3rd branch as timing trigger)
    const huNhatLines = [
      makeLine(1, 'Tý', 'Thủy', 'Huynh Đệ', { isMoving: true, transformedBranchVi: 'Hợi' }),
      makeLine(2, 'Dần', 'Mộc', 'Tử Tôn', { isThe: true }),
      makeLine(3, 'Thìn', 'Thổ', 'Quan Quỷ', { isMoving: true, transformedBranchVi: 'Sửu' }),
      makeLine(4, 'Ngọ', 'Hỏa', 'Thê Tài'),
      makeLine(5, 'Mão', 'Mộc', 'Tử Tôn'),
      makeLine(6, 'Tuất', 'Thổ', 'Quan Quỷ'),
    ];
    const huNhat = computeTamHopCuc(huNhatLines);
    expect(huNhat.primary).toMatchObject({
      code: 'THUY_CUC',
      status: 'PENDING_HU_NHAT',
      formationType: 'HU_NHAT_DAI_DUNG',
      missingBranchVi: 'Thân',
    });
    const huNhatUngKy = synthesizeUngKy({ lines: huNhatLines }, huNhat);
    const huNhatCue = huNhatUngKy.cues.find((c) => c.mechanism === 'TAM_HOP_HU_NHAT');
    expect(huNhatCue).toBeDefined();
    expect(huNhatCue?.triggerBranchesVi).toContain('Thân');

    // 6. All 7 canonical Hóa Tiến & Hóa Thoái pairs
    expect(Object.keys(HOA_TIEN_PAIRS)).toHaveLength(7);
    expect(Object.keys(HOA_THOAI_PAIRS)).toHaveLength(7);
    for (const [from, to] of Object.entries(HOA_TIEN_PAIRS)) {
      expect(classifyHoaTienThoai(from, to), `Tiến ${from}->${to}`).toBe('HOA_TIEN');
    }
    for (const [from, to] of Object.entries(HOA_THOAI_PAIRS)) {
      expect(classifyHoaTienThoai(from, to), `Thoái ${from}->${to}`).toBe('HOA_THOAI');
    }
    expect(classifyHoiDau('Mộc', 'Thủy')).toBe('HOI_DAU_SINH');
    expect(classifyHoiDau('Mộc', 'Kim')).toBe('HOI_DAU_KHAC');

    // 7. Kỵ Thần động khắc Dụng vs Nguyên Thần động cứu (Tham Sinh Vong Khắc) + Hóa Tiến / Hồi Đầu Sinh
    const baseDta = {
      focusRelative: 'Thê Tài',
      effectiveTargetVi: 'Thê Tài',
      dungThanSource: 'HEXAGRAM_LINE',
      primaryDungThanLine: 2,
      dungThanLineNumbers: [2],
      isLuongHien: false,
      dungThanElementVi: 'Thủy',
      nguyenThanElementVi: 'Kim',
      kyThanElementVi: 'Thổ',
      cuuThanElementVi: 'Hỏa',
      dungThanRelativeVi: 'Thê Tài',
      nguyenThanRelativeVi: 'Tử Tôn',
      kyThanRelativeVi: 'Huynh Đệ',
      cuuThanRelativeVi: 'Phụ Mẫu',
    };

    const kyAttacksChart: LiuyaoDiagnosticsChartInput = {
      dungThanAnalysis: baseDta,
      lines: [
        makeLine(1, 'Thìn', 'Thổ', 'Huynh Đệ', { isMoving: true, transformedBranchVi: 'Mùi', transformedElementVi: 'Thổ' }),
        makeLine(2, 'Hợi', 'Thủy', 'Thê Tài', { isThe: true, isMoving: true, transformedBranchVi: 'Tý', transformedElementVi: 'Thủy' }),
        makeLine(3, 'Thân', 'Kim', 'Tử Tôn', { isMoving: false }),
        makeLine(4, 'Ngọ', 'Hỏa', 'Phụ Mẫu'),
        makeLine(5, 'Dần', 'Mộc', 'Quan Quỷ'),
        makeLine(6, 'Mão', 'Mộc', 'Quan Quỷ'),
      ],
    };
    const kyOnlyDyn = computeDungThanDynamics(kyAttacksChart);
    expect(kyOnlyDyn.interactions.map((i) => i.code)).toContain('KY_THAN_DONG_KHAC_DUNG');
    expect(kyOnlyDyn.interactions.map((i) => i.code)).toContain('DUNG_HOA_TIEN');
    expect(kyOnlyDyn.hoaTienLines.map((h) => h.lineNumber)).toEqual([1, 2]);

    const thamSinhChart: LiuyaoDiagnosticsChartInput = {
      ...kyAttacksChart,
      lines: kyAttacksChart.lines.map((l) =>
        l.lineNumber === 3
          ? { ...l, isMoving: true, transformedBranchVi: 'Thìn', transformedElementVi: 'Thổ' }
          : l,
      ),
    };
    const thamSinhDyn = computeDungThanDynamics(thamSinhChart);
    expect(thamSinhDyn.interactions.map((i) => i.code)).toContain('THAM_SINH_VONG_KHAC');
    expect(thamSinhDyn.interactions.map((i) => i.code)).not.toContain('KY_THAN_DONG_KHAC_DUNG');
  });

  it('keeps default /api/chart/bundle (without customCoinLines) strictly <= 245,000 B across all 3 schools', async () => {
    for (const silo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
      const { status, bytes, json } = await postBundle(
        makeSyntheticBundleBody({
          birthInput: {
            ...makeSyntheticBundleBody().birthInput,
            activeSilo: silo,
          },
        }),
      );
      expect(status, silo).toBe(200);
      expect(bytes, `${silo} default payload bytes=${bytes}`).toBeLessThanOrEqual(245_000);
      expect(json.liuyao.hexagramDiagnostics, `${silo} hexagramDiagnostics`).toBeDefined();
      expect(json.liuyao.dungThanAnalysis, `${silo} dungThanAnalysis`).toBeDefined();
      expect(json.liuyao.tamHopCuc, `${silo} tamHopCuc`).toBeDefined();
      expect(json.liuyao.dungThanDynamics, `${silo} dungThanDynamics`).toBeDefined();
      expect(json.liuyao.ungKy, `${silo} ungKy`).toBeDefined();
    }
  });
});
