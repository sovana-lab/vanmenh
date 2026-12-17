import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ZiweiDinhTapHitIR, ZiweiDinhTapReportIR } from 'sovana-kernel';
import type { ExpertQaAnswer, ExpertQaTopicId, ExpertReportViewModel } from '../../api/_lib/expertTypes.js';
import type {
  WebFullBundle,
  WebPalaceViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../../apps/web/src/types/viewModels.js';

const {
  detectDinhTapCucMock,
  evaluateRulesDAGMock,
  getRealDetectDinhTapCuc,
  getRealEvaluateRulesDAG,
  setRealDetectDinhTapCuc,
  setRealEvaluateRulesDAG,
} = vi.hoisted(() => {
  let realDetectFn: ((...args: any[]) => any) | null = null;
  let realEvalFn: ((...args: any[]) => any) | null = null;
  const detectMock = vi.fn((...args: any[]) => {
    if (!realDetectFn) {
      throw new Error('real detectDinhTapCuc not initialized yet');
    }
    return realDetectFn(...args);
  });
  const evalMock = vi.fn((...args: any[]) => {
    if (!realEvalFn) {
      throw new Error('real evaluateRulesDAG not initialized yet');
    }
    return realEvalFn(...args);
  });
  return {
    detectDinhTapCucMock: detectMock,
    evaluateRulesDAGMock: evalMock,
    getRealDetectDinhTapCuc: () => realDetectFn,
    getRealEvaluateRulesDAG: () => realEvalFn,
    setRealDetectDinhTapCuc: (fn: (...args: any[]) => any) => {
      realDetectFn = fn;
    },
    setRealEvaluateRulesDAG: (fn: (...args: any[]) => any) => {
      realEvalFn = fn;
    },
  };
});

vi.mock('sovana-kernel', async (importOriginal) => {
  const actual = await importOriginal<typeof import('sovana-kernel')>();
  setRealDetectDinhTapCuc(actual.detectDinhTapCuc);
  return {
    ...actual,
    detectDinhTapCuc: detectDinhTapCucMock,
  };
});

vi.mock('sovana-solver', async (importOriginal) => {
  const actual = await importOriginal<typeof import('sovana-solver')>();
  setRealEvaluateRulesDAG(actual.evaluateRulesDAG);
  return {
    ...actual,
    evaluateRulesDAG: evaluateRulesDAGMock,
  };
});

import chartBundleRoute from '../../api/chart/bundle.js';
import expertAskRoute from '../../api/expert/[action].js';
import { isFilteredDinhTapMedicalHit, sanitizeDinhTapReport } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { PalaceDetailContent } from '../../apps/web/src/components/studio/PalaceDetailContent.js';

const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const WEB_SRC_DIR = path.join(WEB_DIR, 'src');
const WEB_DIST_DIR = path.join(WEB_DIR, 'dist');
const API_DIR = path.join(REPO_ROOT, 'api');
const SHARED_ENGINE_DIR = path.join(REPO_ROOT, 'shared', 'engine');

const webRequire = createRequire(path.join(WEB_DIR, 'package.json'));
const { createElement } = webRequire('react') as typeof import('react');
const { renderToStaticMarkup } = webRequire('react-dom/server') as typeof import('react-dom/server');

const SYNTHETIC_MINH_QUAN = {
  name: 'Nguyễn Minh Quân',
  gender: 'male' as const,
  year: 1995,
  month: 6,
  day: 15,
  hour: 10,
  minute: 30,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Hà Nội',
  currentLocation: 'Hà Nội',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

const SYNTHETIC_QUOC_BAO = {
  name: 'Trần Quốc Bảo',
  gender: 'male' as const,
  year: 1993,
  month: 5,
  day: 14,
  hour: 9,
  minute: 30,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Đà Nẵng',
  currentLocation: 'Đà Nẵng',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

const POISONED_MEDICAL_TOKEN_RE =
  /(?<![\p{L}\p{N}])(?:tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|ung thư|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|đường huyết|dạ dày|thận thủy|gan thận|gan mật|phòng bệnh sớm|phổi)(?![\p{L}\p{N}])/iu;

const FORBIDDEN_II11_RE = /(?:II\.11(?![0-9])|\b11\.[12](?:\.\d+)?\b)/i;

function makeDinhTapHit(overrides: Partial<ZiweiDinhTapHitIR>): ZiweiDinhTapHitIR {
  return {
    id: 'DT-SYNTH',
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
    detailVi: 'Đại hạn gặp cát địa giúp củng cố sự nghiệp và uy tín.',
    adviceVi: 'Tập trung trau dồi chuyên môn và mở rộng hợp tác bền vững.',
    ...overrides,
  };
}

function buildPoisonedAndBenignDinhTapReport(): ZiweiDinhTapReportIR {
  const poisonedHits: ZiweiDinhTapHitIR[] = [
    makeDinhTapHit({
      id: 'DT-POISON-NAME',
      no: 901,
      nameVi: 'Biến chứng tim mạch và đột quỵ',
      detailVi: 'Vận hạn cần chú ý giữ nhịp độ làm việc điều độ.',
    }),
    makeDinhTapHit({
      id: 'DT-POISON-II11',
      no: 902,
      nameVi: 'Hạn Quan Phủ',
      classicalNote: 'Tân Biên mục II.11 luận tật ách',
    }),
    makeDinhTapHit({
      id: 'DT-POISON-1112',
      no: 903,
      nameVi: 'Hạn Tang Hổ',
      classicalNote: 'Tân Biên mục 11.1.2 tổng luận',
    }),
    makeDinhTapHit({
      id: 'DT-POISON-DETAIL',
      no: 904,
      nameVi: 'Hạn Mộc Khắc Thổ',
      detailVi: 'Cẩn trọng nguy cơ phẫu thuật, huyết áp tăng cao và tiểu đường.',
    }),
    makeDinhTapHit({
      id: 'DT-POISON-ADVICE',
      no: 905,
      nameVi: 'Hạn Song Sát',
      adviceVi: 'Nên đi khám sức khỏe định kỳ để phòng bệnh sớm, kiểm tra thị lực và phổi.',
    }),
  ];

  const benignHits: ZiweiDinhTapHitIR[] = [
    makeDinhTapHit({
      id: 'DT-BENIGN-ACTIVE',
      no: 11,
      nameVi: 'Khô Mộc Phùng Xuân',
      classicalNote: 'Toàn Thư Quyển 1 · Mệnh suy hạn hảo',
      detailVi: 'Đại hạn chuyển cát giúp củng cố sự nghiệp và nền tảng tài chính.',
    }),
    makeDinhTapHit({
      id: 'DT-BENIGN-ALL',
      no: 12,
      nameVi: 'Trúc La Tam Hạn',
      classicalNote: 'Toàn Thư Quyển 1 · Sát Phá Tham đồng hội',
      unit: 'LUU_NIEN',
      detailVi: 'Lưu niên báo hiệu giai đoạn đổi mới phương thức làm việc.',
    }),
  ];

  return {
    targetYear: 2026,
    targetAge: 32,
    activeHits: [...poisonedHits, benignHits[0]!],
    allHits: [...poisonedHits, ...benignHits],
  };
}

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(fullPath));
    } else {
      out.push(fullPath);
    }
  }
  return out;
}

function stripJsComments(source: string): string {
  let out = '';
  let i = 0;
  let state: 'code' | 'single' | 'double' | 'template' | 'lineComment' | 'blockComment' = 'code';

  while (i < source.length) {
    const ch = source[i]!;
    const next = source[i + 1] ?? '';

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'lineComment';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'blockComment';
        i += 2;
        continue;
      }
      if (ch === "'") state = 'single';
      else if (ch === '"') state = 'double';
      else if (ch === '`') state = 'template';
      out += ch;
      i += 1;
      continue;
    }

    if (state === 'lineComment') {
      if (ch === '\n' || ch === '\r') {
        state = 'code';
        out += ch;
      }
      i += 1;
      continue;
    }

    if (state === 'blockComment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        out += ' ';
        i += 2;
      } else {
        if (ch === '\n' || ch === '\r') out += ch;
        i += 1;
      }
      continue;
    }

    // Inside string/template literal: preserve verbatim, respecting escapes
    out += ch;
    if (ch === '\\' && i + 1 < source.length) {
      out += source[i + 1]!;
      i += 2;
      continue;
    }
    if (
      (state === 'single' && ch === "'") ||
      (state === 'double' && ch === '"') ||
      (state === 'template' && ch === '`')
    ) {
      state = 'code';
    }
    i += 1;
  }

  return out;
}

function extractModuleSpecifiers(codeWithoutComments: string): string[] {
  const specs: string[] = [];
  const staticRe = /(?:^|[;\n\r])\s*(?:import|export)\s+(?:type\s+)?(?:[^'"`\n;]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
  const dynamicRe = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  const requireRe = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

  for (const re of [staticRe, dynamicRe, requireRe]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(codeWithoutComments)) !== null) {
      if (m[1]) specs.push(m[1]);
    }
  }
  return specs;
}

function isWithinDir(targetPath: string, parentDir: string): boolean {
  const rel = path.relative(parentDir, targetPath);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

const BRANCH_NAMES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
];

function makeStar(name: string, isMajor: boolean, brightness: string | null = null): WebStarViewModel {
  return {
    name,
    isMajor,
    elementVi: 'Hỏa',
    brightness,
    sihuaTransform: null,
  };
}

function makeCuePalace(palaceName: string, branchIndex: number): WebPalaceViewModel {
  return {
    branchIndex,
    branchVi: BRANCH_NAMES[branchIndex] ?? 'Tý',
    stemIndex: branchIndex % 10,
    stemVi: 'Giáp',
    palaceName,
    isMenh: palaceName === 'Mệnh',
    isThan: false,
    tuanTrung: false,
    trietLo: false,
    daiHanStartAge: 22,
    daiHanEndAge: 31,
    trangSinhLabel: 'Mộc Dục',
    thaiTueLabel: 'Bạch Hổ',
    bacSyLabel: 'Bác Sỹ',
    majorStars: [makeStar('Thái Dương', true, 'Miếu'), makeStar('Cự Môn', true, 'Vượng')],
    minorStars: [
      makeStar('Kình Dương', false, 'Đắc'),
      makeStar('Bạch Hổ', false, 'Đắc'),
      makeStar('Mộc Dục', false, null),
    ],
    voChinhDieu: false,
    borrowedMajorStars: [],
    tamKhongTypes: [],
    tuLinhPresent: [],
    luuDongTinh: [],
  };
}

function makeControlSheet(palacesByBranch: WebPalaceViewModel[]): WebZiweiSheetViewModel {
  return {
    silo: 'nam-phai',
    siloLabelVi: 'Tử Vi Nam Phái',
    cucNumber: 2,
    cucNameVi: 'Thủy Nhị Cục',
    napAmVi: 'Hải Trung Kim',
    menhBranch: 0,
    thanBranch: 2,
    menhChu: 'Tham Lang',
    thanChu: 'Linh Tinh',
    tuanBranches: [0, 1],
    trietBranches: [2, 3],
    palacesByBranch,
    luuNienSihua: [],
    nguyetHan: [],
    daiHanSihua: null,
    luuNienSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 32,
      luuNienPalaceBranch: 4,
      tieuHanPalaceBranch: 4,
      activeDaiHanPalaceBranch: 4,
    },
  };
}

describe('Gen-11 Security A+ Final Defense-in-Depth Suite', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    const realDetect = getRealDetectDinhTapCuc();
    if (realDetect) {
      detectDinhTapCucMock.mockReset();
      detectDinhTapCucMock.mockImplementation((...args: unknown[]) => realDetect(...args));
    }
    const realEval = getRealEvaluateRulesDAG();
    if (realEval) {
      evaluateRulesDAGMock.mockReset();
      evaluateRulesDAGMock.mockImplementation((...args: unknown[]) => realEval(...args));
    }
  });

  describe('1. Defense-in-depth dinhTapReport & expertQa medical/II.11 filtering', () => {
    it('isFilteredDinhTapMedicalHit and sanitizeDinhTapReport strip poisoned hits across all fields while preserving benign hits', () => {
      const poisonedReport = buildPoisonedAndBenignDinhTapReport();
      for (const hit of poisonedReport.activeHits.slice(0, 5)) {
        expect(isFilteredDinhTapMedicalHit(hit), hit.id).toBe(true);
      }
      expect(
        isFilteredDinhTapMedicalHit(
          makeDinhTapHit({ id: 'DT-POISON-PALACE', palaceName: 'Tật Ách · tim mạch' }),
        ),
      ).toBe(true);
      expect(
        isFilteredDinhTapMedicalHit(
          makeDinhTapHit({ id: 'DT-POISON-HANZI-II11', hanziOriginal: 'II.11 疾厄' }),
        ),
      ).toBe(true);
      for (const benign of poisonedReport.allHits.slice(5)) {
        expect(isFilteredDinhTapMedicalHit(benign), benign.id).toBe(false);
      }

      const sanitized = sanitizeDinhTapReport(poisonedReport);
      expect(sanitized.activeHits.map((h) => h.id)).toEqual(['DT-BENIGN-ACTIVE']);
      expect(sanitized.allHits.map((h) => h.id)).toEqual(['DT-BENIGN-ACTIVE', 'DT-BENIGN-ALL']);
      const serialized = JSON.stringify(sanitized);
      expect(serialized).not.toMatch(POISONED_MEDICAL_TOKEN_RE);
      expect(serialized).not.toMatch(FORBIDDEN_II11_RE);
    });

    it('POST /api/chart/bundle strips poisoned dinhTapReport hits across nam-phai, toan-thu, and bac-phai-phi-tinh while preserving benign hits', async () => {
      const poisonedReport = buildPoisonedAndBenignDinhTapReport();
      detectDinhTapCucMock.mockImplementation(() => poisonedReport);

      const silos = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const;
      for (const activeSilo of silos) {
        resetRateLimitStore();
        const res = await chartBundleRoute.fetch(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              birthInput: { ...SYNTHETIC_MINH_QUAN, activeSilo },
              includeXray: true,
              includeAltSilos: true,
            }),
          }),
        );
        expect(res.status, activeSilo).toBe(200);

        const bundleJson = (await res.json()) as WebFullBundle & {
          namPhaiSheet?: WebZiweiSheetViewModel;
          toanThuSheet?: WebZiweiSheetViewModel;
          bacPhaiSheet?: WebZiweiSheetViewModel;
          expertReport?: ExpertReportViewModel;
        };

        const sheetsToCheck = [
          bundleJson.activeSheet,
          bundleJson.namPhaiSheet,
          bundleJson.toanThuSheet,
          bundleJson.bacPhaiSheet,
        ].filter((s): s is WebZiweiSheetViewModel => Boolean(s));

        for (const sheet of sheetsToCheck) {
          expect(sheet.dinhTapReport?.activeHits.map((h) => h.id)).toEqual(['DT-BENIGN-ACTIVE']);
          expect(sheet.dinhTapReport?.allHits.map((h) => h.id)).toEqual([
            'DT-BENIGN-ACTIVE',
            'DT-BENIGN-ALL',
          ]);
        }

        const ch6 = bundleJson.expertReport?.chapters.find((c) => c.id === 'van-han');
        expect(ch6).toBeDefined();
        const dinhTapCites = ch6!.layer2Evidence.classicalCitations.filter((c) => c.kind === 'dinh_tap');
        expect(dinhTapCites.length).toBeGreaterThanOrEqual(1);
        expect(dinhTapCites.some((c) => c.quoteVi.includes('Khô Mộc Phùng Xuân'))).toBe(true);

        const serialized = JSON.stringify(bundleJson);
        const medMatch = POISONED_MEDICAL_TOKEN_RE.exec(serialized);
        expect(
          medMatch ? `${medMatch[0]} @ ${serialized.slice(Math.max(0, medMatch.index - 100), medMatch.index + 120)}` : null,
          `Medical leak in /api/chart/bundle (${activeSilo})`,
        ).toBeNull();
        expect(serialized, `II.11 leak in /api/chart/bundle (${activeSilo})`).not.toMatch(
          FORBIDDEN_II11_RE,
        );
      }

      expect(detectDinhTapCucMock).toHaveBeenCalled();
    });

    it('POST /api/expert/ask strips poisoned dinhTap.activeHits on non-health topics (cong-danh, tien-bac, nam-hien-tai) with 0 medical/II.11 leaks', async () => {
      const poisonedReport = buildPoisonedAndBenignDinhTapReport();
      detectDinhTapCucMock.mockImplementation(() => poisonedReport);

      const topics: Extract<ExpertQaTopicId, 'cong-danh' | 'tien-bac' | 'nam-hien-tai'>[] = [
        'cong-danh',
        'tien-bac',
        'nam-hien-tai',
      ];
      const silos = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const;

      for (const activeSilo of silos) {
        for (const topicId of topics) {
          resetRateLimitStore();
          const res = await expertAskRoute.fetch(
            new Request('http://localhost/api/expert/ask', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                birthInput: { ...SYNTHETIC_QUOC_BAO, activeSilo },
                topicId,
                questionText: `Luận giải chi tiết về ${topicId} năm 2026`,
              }),
            }),
          );
          expect(res.status, `${activeSilo}/${topicId}`).toBe(200);
          const json = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
          expect(json.ok).toBe(true);

          const serialized = JSON.stringify(json.answer);
          expect(serialized, `Medical leak in /api/expert/ask (${activeSilo}/${topicId})`).not.toMatch(
            POISONED_MEDICAL_TOKEN_RE,
          );
          expect(serialized, `II.11 leak in /api/expert/ask (${activeSilo}/${topicId})`).not.toMatch(
            FORBIDDEN_II11_RE,
          );

          for (const cite of json.answer.evidence.classicalCitations) {
            if (cite.kind === 'dinh_tap') {
              expect(cite.quoteVi).toContain('Khô Mộc Phùng Xuân');
              expect(cite.sourceVi).not.toMatch(FORBIDDEN_II11_RE);
            }
          }
        }
      }

      expect(detectDinhTapCucMock).toHaveBeenCalled();
    });

    it('POST /api/expert/ask filters poisoned dinhTap.activeHits BEFORE .slice(0, 1) and preserves benign dinh_tap fallback citation when kb slots are open', async () => {
      const poisonedReport = buildPoisonedAndBenignDinhTapReport();
      detectDinhTapCucMock.mockImplementation(() => poisonedReport);
      evaluateRulesDAGMock.mockImplementation(() => ({
        schemaVersion: '1.0.0',
        totalRulesEvaluated: 0,
        strataEvaluated: [],
        contextFilter: null,
        nodes: [],
        conflicts: [],
      }));

      const topics: Extract<ExpertQaTopicId, 'cong-danh' | 'tien-bac' | 'nam-hien-tai'>[] = [
        'cong-danh',
        'tien-bac',
        'nam-hien-tai',
      ];
      for (const topicId of topics) {
        resetRateLimitStore();
        const res = await expertAskRoute.fetch(
          new Request('http://localhost/api/expert/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              birthInput: { ...SYNTHETIC_QUOC_BAO, activeSilo: 'nam-phai' },
              topicId,
              questionText: `Luận giải ${topicId} năm 2026`,
            }),
          }),
        );
        expect(res.status, topicId).toBe(200);
        const json = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
        expect(json.ok).toBe(true);

        const dinhTapCites = json.answer.evidence.classicalCitations.filter((c) => c.kind === 'dinh_tap');
        expect(dinhTapCites, `${topicId} must retain benign dinh_tap fallback`).toHaveLength(1);
        expect(dinhTapCites[0]!.quoteVi).toContain('Khô Mộc Phùng Xuân');

        const serialized = JSON.stringify(json.answer);
        expect(serialized, `Medical leak in fallback QA (${topicId})`).not.toMatch(POISONED_MEDICAL_TOKEN_RE);
        expect(serialized, `II.11 leak in fallback QA (${topicId})`).not.toMatch(FORBIDDEN_II11_RE);
      }
    });

    it('never leaks 11.1.10 / 11.2.11 citations on nam-phai Tật Ách when Lưu Niên (QA) or Đại Hạn (Ch.6) lands on Tật Ách with Tuần/Triệt/Thất Sát', async () => {
      resetRateLimitStore();
      const qaRes = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            birthInput: {
              fullName: 'Trần Gia An',
              gender: 'male',
              year: 1990,
              month: 6,
              day: 15,
              hour: 4,
              minute: 0,
              calendarMode: 'VN_HISTORICAL',
              leapMonthPolicy: 'keep',
              lateZiPolicy: 'next-day',
              timeMode: 'civil',
              birthLocation: 'Hà Nội',
              currentLocation: 'Hà Nội',
              targetYear: 2031,
              activeSilo: 'nam-phai',
              hourCertaintyMode: 'EXACT_TIME',
            },
            topicId: 'nam-hien-tai',
            questionText: 'Vận trình năm 2031 cần lưu ý gì?',
          }),
        }),
      );
      expect(qaRes.status).toBe(200);
      const qaJson = await qaRes.json();
      expect(JSON.stringify(qaJson)).not.toMatch(FORBIDDEN_II11_RE);

      resetRateLimitStore();
      const bundleRes = await chartBundleRoute.fetch(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: 'Lê Hoàng Đức',
            gender: 'male',
            year: 1952,
            month: 6,
            day: 15,
            hour: 12,
            minute: 0,
            calendarMode: 'VN_HISTORICAL',
            leapMonthPolicy: 'keep',
            lateZiPolicy: 'next-day',
            timeMode: 'civil',
            birthLocation: 'Hà Nội',
            currentLocation: 'Hà Nội',
            targetYear: 2026,
            activeSilo: 'nam-phai',
            hourCertaintyMode: 'EXACT_TIME',
          }),
        }),
      );
      expect(bundleRes.status).toBe(200);
      const bundleJson = await bundleRes.json();
      expect(JSON.stringify(bundleJson.expertReport)).not.toMatch(FORBIDDEN_II11_RE);
    });
  });

  describe('2. Symmetric Tật Ách gating in PalaceDetailContent (Plain & Expert Mode)', () => {
    it('suppresses everydayCuesBlock for Tật Ách in BOTH plain and expert modes while rendering it for Quan Lộc', () => {
      const palacesByBranch = PALACE_NAMES.map((name, idx) => makeCuePalace(name, idx));
      const sheet = makeControlSheet(palacesByBranch);
      const tatAchPalace = palacesByBranch[7]!;
      const quanLocPalace = palacesByBranch[4]!;

      for (const readingMode of ['plain', 'expert'] as const) {
        const tatAchHtml = renderToStaticMarkup(
          createElement(PalaceDetailContent, {
            palace: tatAchPalace,
            sheet,
            readingMode,
          }),
        );
        expect(tatAchHtml, `Tật Ách (${readingMode}) must suppress data-testid`).not.toContain(
          'data-testid="palace-everyday-symbolism"',
        );
        expect(tatAchHtml, `Tật Ách (${readingMode}) must suppress heading`).not.toContain(
          'Ứng tượng đời thường',
        );

        const quanLocHtml = renderToStaticMarkup(
          createElement(PalaceDetailContent, {
            palace: quanLocPalace,
            sheet,
            readingMode,
          }),
        );
        expect(quanLocHtml, `Quan Lộc (${readingMode}) must render data-testid`).toContain(
          'data-testid="palace-everyday-symbolism"',
        );
        expect(quanLocHtml, `Quan Lộc (${readingMode}) must render heading`).toContain(
          'Ứng tượng đời thường',
        );
        expect(quanLocHtml).toContain('Thái Dương');
      }
    });
  });

  describe('3. Infrastructure & architectural security invariants', () => {
    it('vite.config.ts enforces sourcemap: false and apps/web/dist (if built) contains 0 .map files', () => {
      const viteConfigPath = path.join(WEB_DIR, 'vite.config.ts');
      const viteConfigSrc = fs.readFileSync(viteConfigPath, 'utf8');
      expect(viteConfigSrc).toMatch(/sourcemap:\s*false/);

      if (fs.existsSync(WEB_DIST_DIR)) {
        const mapFiles = walkFiles(WEB_DIST_DIR).filter((f) => f.endsWith('.map'));
        expect(mapFiles).toEqual([]);
      }
    });

    it('keeps serverless route count under api/ (excluding api/_lib/) <= 12', () => {
      const apiLibDir = path.join(API_DIR, '_lib');
      const routeFiles = walkFiles(API_DIR).filter(
        (file) => !isWithinDir(file, apiLibDir) && /\.(?:ts|js|mts|mjs)$/.test(file),
      );
      expect(routeFiles.length).toBeGreaterThan(0);
      expect(routeFiles.length).toBeLessThanOrEqual(12);
    });

    it('has zero import/export/require statements targeting shared/engine in apps/web/src (ignoring comments)', () => {
      const webSourceFiles = walkFiles(WEB_SRC_DIR).filter((f) => /\.(?:ts|tsx)$/.test(f));
      expect(webSourceFiles.length).toBeGreaterThan(0);

      const offending: string[] = [];
      for (const file of webSourceFiles) {
        const raw = fs.readFileSync(file, 'utf8');
        const codeOnly = stripJsComments(raw);
        const specifiers = extractModuleSpecifiers(codeOnly);
        for (const spec of specifiers) {
          if (spec.startsWith('.')) {
            const resolved = path.resolve(path.dirname(file), spec);
            if (isWithinDir(resolved, SHARED_ENGINE_DIR) || resolved === SHARED_ENGINE_DIR) {
              offending.push(`${path.relative(REPO_ROOT, file)} -> ${spec}`);
            }
          } else if (/shared\/engine/.test(spec)) {
            offending.push(`${path.relative(REPO_ROOT, file)} -> ${spec}`);
          }
        }
      }

      expect(offending).toEqual([]);
    });
  });
});
