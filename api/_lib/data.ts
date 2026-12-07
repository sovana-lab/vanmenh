import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { preloadGeoTimeData } from 'sovana-geo-time/data';
import { preloadKernelData } from 'sovana-kernel/data';
import type { RectificationQuestion, RuleIR } from 'sovana-solver';
import { preloadSolverData } from 'sovana-solver/data';
import type { VanmenhRuleIR } from '@vanmenh/kb';

const require = createRequire(import.meta.url);

let preloadPromise: Promise<void> | null = null;
let cachedRules: VanmenhRuleIR[] | null = null;
let cachedInvariantRules: RuleIR[] | null = null;
let cachedRuleMap: Map<string, VanmenhRuleIR> | null = null;
let cachedQuestions: RectificationQuestion[] | null = null;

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
  cachedRules = list;
  cachedInvariantRules = list.filter(
    (r) => r.silo === 'bazi' || r.silo === 'liuyao',
  ) as unknown as RuleIR[];
  cachedRuleMap = new Map(list.map((r) => [r.id, r]));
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

export async function ensureServerDataReady(): Promise<void> {
  if (!preloadPromise) {
    preloadPromise = Promise.all([
      preloadGeoTimeData(),
      preloadKernelData(),
      preloadSolverData(),
    ])
      .then(() => {
        loadKbRulesFromDisk();
        loadQuestionsFromDisk();
      })
      .catch((err) => {
        preloadPromise = null;
        throw err;
      });
  }
  return preloadPromise;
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
