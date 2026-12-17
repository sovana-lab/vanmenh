import { effectivePalaceEvidence } from './palaceEvidence.js';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { getSovanaWasmEngine } from 'sovana-geo-time';
import { preloadGeoTimeData } from 'sovana-geo-time/data';
import { preloadKernelData } from 'sovana-kernel/data';
import type { RectificationQuestion, RuleIR } from 'sovana-solver';
import { preloadSolverData } from 'sovana-solver/data';
import type { VanmenhRuleIR } from '@vanmenh/kb';

const require = createRequire(import.meta.url);

export interface ZhouyiLineClassicRecord {
  lineNumber: number;
  lineTitleVi: string;
  haoTuZh: string;
  haoTuVi: string;
  tieuTuongZh?: string;
  polarity: 'CAT' | 'TRUNG' | 'HUNG';
  modernAdviceVi: string;
}

export interface ZhouyiExtraLineRecord {
  lineTitleVi: string;
  haoTuZh: string;
  haoTuVi: string;
  modernAdviceVi: string;
}

export interface ZhouyiHexagramClassicRecord {
  kingWenNumber: number;
  code6bit: string;
  nameZh: string;
  nameVi: string;
  hanViet: string;
  polarity: 'CAT' | 'TRUNG' | 'HUNG';
  coreThemeVi: string;
  quaiTuZh: string;
  quaiTuVi: string;
  daiTuongZh: string;
  daiTuongVi: string;
  phanBoiChauRef?: string;
  phanBoiChauExcerptVi?: string;
  modernInterpretationVi: string;
  everydaySymbolsVi: string[];
  actionableAdviceVi: string;
  lines: ZhouyiLineClassicRecord[];
  extraLine?: ZhouyiExtraLineRecord;
}

let preloadPromise: Promise<void> | null = null;
let geoTimePromise: Promise<void> | null = null;
let kernelPromise: Promise<void> | null = null;
let solverPromise: Promise<void> | null = null;
let kbRulesPromise: Promise<void> | null = null;
let rectificationPromise: Promise<void> | null = null;
let zhouyiPromise: Promise<void> | null = null;

let geoTimeLoaded = false;
let kernelLoaded = false;
let solverLoaded = false;

let cachedRules: VanmenhRuleIR[] | null = null;
let cachedInvariantRules: RuleIR[] | null = null;
let cachedRuleMap: Map<string, VanmenhRuleIR> | null = null;
let cachedQuestions: RectificationQuestion[] | null = null;
let cachedZhouyiMap: Map<number, ZhouyiHexagramClassicRecord> | null = null;

function resolveJsonAsset(specifier: string, fallbackRelativePath: string): string {
  try {
    return require.resolve(specifier);
  } catch {
    const fromCwd = path.resolve(process.cwd(), fallbackRelativePath);
    if (fs.existsSync(fromCwd)) {
      return fromCwd;
    }
    throw new Error(`Unable to locate asset '${specifier}' or '${fromCwd}'`);
  }
}

function loadKbRulesFromDisk(): VanmenhRuleIR[] {
  if (cachedRules) return cachedRules;
  const filePath = resolveJsonAsset('@vanmenh/kb/vanmenh_rules.json', 'kb/vanmenh_rules.json');
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
  const list = Array.isArray(raw)
    ? (raw as VanmenhRuleIR[])
    : raw && typeof raw === 'object' && Array.isArray((raw as { rules?: unknown }).rules)
      ? ((raw as { rules: VanmenhRuleIR[] }).rules)
      : null;
  if (!list) {
    throw new Error('Invalid vanmenh_rules.json payload');
  }
  cachedRules = list.map(effectivePalaceEvidence);
  cachedInvariantRules = cachedRules.filter(
    (r) => r.silo === 'bazi' || r.silo === 'liuyao',
  ) as unknown as RuleIR[];
  cachedRuleMap = new Map(cachedRules.map((r) => [r.id, r]));
  return cachedRules;
}

function loadQuestionsFromDisk(): RectificationQuestion[] {
  if (cachedQuestions) return cachedQuestions;
  const filePath = resolveJsonAsset(
    '@vanmenh/rectification-bank/question_bank.json',
    'rectification-bank/question_bank.json',
  );
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
  const list = Array.isArray(raw)
    ? (raw as RectificationQuestion[])
    : raw && typeof raw === 'object' && Array.isArray((raw as { questions?: unknown }).questions)
      ? ((raw as { questions: RectificationQuestion[] }).questions)
      : null;
  if (!list) {
    throw new Error('Invalid question_bank.json payload');
  }
  cachedQuestions = list;
  return cachedQuestions;
}

function loadZhouyi64FromDisk(): Map<number, ZhouyiHexagramClassicRecord> {
  if (cachedZhouyiMap) return cachedZhouyiMap;
  const filePath = resolveJsonAsset('@vanmenh/kb/zhouyi_64.json', 'kb/zhouyi_64.json');
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
  const list =
    raw && typeof raw === 'object' && Array.isArray((raw as { hexagrams?: unknown }).hexagrams)
      ? ((raw as { hexagrams: ZhouyiHexagramClassicRecord[] }).hexagrams)
      : Array.isArray(raw)
        ? (raw as ZhouyiHexagramClassicRecord[])
        : null;
  if (!list || list.length !== 64) {
    throw new Error('Invalid zhouyi_64.json payload (expected 64 hexagrams)');
  }
  cachedZhouyiMap = new Map(list.map((h) => [h.kingWenNumber, h]));
  return cachedZhouyiMap;
}

export async function ensureGeoTimeReady(): Promise<void> {
  if (!geoTimePromise) {
    geoTimePromise = preloadGeoTimeData()
      .then(() => {
        getSovanaWasmEngine();
        geoTimeLoaded = true;
      })
      .catch((err) => {
        geoTimePromise = null;
        geoTimeLoaded = false;
        throw err;
      });
  }
  return geoTimePromise;
}

export async function ensureKernelReady(): Promise<void> {
  if (!kernelPromise) {
    kernelPromise = preloadKernelData()
      .then(() => {
        kernelLoaded = true;
      })
      .catch((err) => {
        kernelPromise = null;
        kernelLoaded = false;
        throw err;
      });
  }
  return kernelPromise;
}

export async function ensureSolverReady(): Promise<void> {
  if (!solverPromise) {
    solverPromise = preloadSolverData()
      .then(() => {
        solverLoaded = true;
      })
      .catch((err) => {
        solverPromise = null;
        solverLoaded = false;
        throw err;
      });
  }
  return solverPromise;
}

export async function ensureKbRulesReady(): Promise<void> {
  if (!kbRulesPromise) {
    kbRulesPromise = Promise.resolve()
      .then(() => {
        loadKbRulesFromDisk();
      })
      .catch((err) => {
        kbRulesPromise = null;
        throw err;
      });
  }
  return kbRulesPromise;
}

export async function ensureRectificationReady(): Promise<void> {
  if (!rectificationPromise) {
    rectificationPromise = Promise.resolve()
      .then(() => {
        loadQuestionsFromDisk();
      })
      .catch((err) => {
        rectificationPromise = null;
        throw err;
      });
  }
  return rectificationPromise;
}

export async function ensureZhouyiReady(): Promise<void> {
  if (!zhouyiPromise) {
    zhouyiPromise = Promise.resolve()
      .then(() => {
        loadZhouyi64FromDisk();
      })
      .catch((err) => {
        zhouyiPromise = null;
        throw err;
      });
  }
  return zhouyiPromise;
}

export function getDataAssetLoadState(): {
  geoTime: boolean;
  kernel: boolean;
  solver: boolean;
  kbRules: boolean;
  rectification: boolean;
  zhouyi: boolean;
} {
  return {
    geoTime: geoTimeLoaded,
    kernel: kernelLoaded,
    solver: solverLoaded,
    kbRules: cachedRules !== null,
    rectification: cachedQuestions !== null,
    zhouyi: cachedZhouyiMap !== null,
  };
}

export async function ensureServerDataReady(): Promise<void> {
  if (!preloadPromise) {
    preloadPromise = Promise.all([
      ensureGeoTimeReady(),
      ensureKernelReady(),
      ensureSolverReady(),
    ])
      .then(() =>
        Promise.all([
          ensureKbRulesReady(),
          ensureRectificationReady(),
          ensureZhouyiReady().catch((err) => {
            // Optional Zhouyi classic dataset: missing zhouyi_64.json must not break
            // non-Zhouyi REST /api/agent actions (matching MCP optional Zhouyi loading).
            if (
              err instanceof Error &&
              ((err as NodeJS.ErrnoException).code === 'ENOENT' ||
                err.message.includes('Unable to locate asset'))
            ) {
              return;
            }
            throw err;
          }),
        ]),
      )
      .then(() => undefined)
      .catch((err) => {
        preloadPromise = null;
        throw err;
      });
  }
  return preloadPromise;
}

export function getZhouyiHexagramMap(): Map<number, ZhouyiHexagramClassicRecord> {
  return loadZhouyi64FromDisk();
}

export function getKbRules(): RuleIR[] {
  return loadKbRulesFromDisk() as unknown as RuleIR[];
}

export function getInvariantNonZiweiKbRules(): RuleIR[] {
  if (!cachedInvariantRules) {
    loadKbRulesFromDisk();
  }
  return cachedInvariantRules!;
}

export function getKbRuleMap(): Map<string, VanmenhRuleIR> {
  if (!cachedRuleMap) {
    loadKbRulesFromDisk();
  }
  return cachedRuleMap!;
}

export function getRectificationQuestions(): RectificationQuestion[] {
  return loadQuestionsFromDisk();
}
