import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '../..');
const SHARED_DIR = path.join(REPO_ROOT, 'shared');
const CONTRACTS_DIR = path.join(SHARED_DIR, 'contracts');
const ENGINE_DIR = path.join(SHARED_DIR, 'engine');
const HELPERS_DIR = path.join(ENGINE_DIR, 'helpers');
const RULES_DIR = path.join(ENGINE_DIR, 'rules');

function walkTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(fullPath));
    } else if (/\.(?:ts|tsx|mts)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function extractRelativeImportSpecifiers(source: string): string[] {
  const specs: string[] = [];
  const regex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(source)) !== null) {
    if (match[1]) specs.push(match[1]);
  }
  return specs;
}

function resolveTsTarget(fromFile: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [
    base.replace(/\.js$/, '.ts'),
    base.replace(/\.mjs$/, '.mts'),
    `${base}.ts`,
    path.join(base, 'index.ts'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return path.normalize(c);
  }
  return path.normalize(base.replace(/\.js$/, '.ts'));
}

function relFromShared(absPath: string): string {
  return path.relative(SHARED_DIR, absPath).replace(/\\/g, '/');
}

function classifyTier(relPath: string): 'tier0-contracts' | 'tier1-helpers' | 'tier2-rules' | 'tier3-composer' | 'root-shim' | 'other' {
  if (relPath.startsWith('contracts/')) return 'tier0-contracts';
  if (relPath.startsWith('engine/helpers/')) return 'tier1-helpers';
  if (relPath.startsWith('engine/rules/')) return 'tier2-rules';
  if (relPath.startsWith('engine/composer/')) return 'tier3-composer';
  if (!relPath.includes('/')) return 'root-shim';
  return 'other';
}

describe('Task 2: Strict 4-Tier Acyclic DAG across shared/contracts & shared/engine + fivePalacesRules', () => {
  it('contains all required Tier 1 helper and Tier 2 rule modules under shared/engine/', () => {
    const requiredHelpers = ['palaceHelpers.ts', 'baziHelpers.ts'];
    const requiredRules = [
      'pairReadings.ts',
      'auxiliaryRules.ts',
      'relationship.ts',
      'palaceContext.ts',
      'tanBienExpandedRules.ts',
      'baziZbzqEvaluators.ts',
      'fivePalacesRules.ts',
      'tanBienWave3Rules.ts',
    ];
    for (const h of requiredHelpers) {
      expect(fs.existsSync(path.join(HELPERS_DIR, h)), `Missing shared/engine/helpers/${h}`).toBe(true);
    }
    for (const r of requiredRules) {
      expect(fs.existsSync(path.join(RULES_DIR, r)), `Missing shared/engine/rules/${r}`).toBe(true);
    }
  });

  it('enforces strict tier boundaries: Tier 0 -> Tier 0; Tier 1 -> Tier 0 only; Tier 2 -> Tier 0 + Tier 1 only (0 cross-rule imports)', () => {
    const files = [...walkTsFiles(CONTRACTS_DIR), ...walkTsFiles(ENGINE_DIR)];
    expect(files.length).toBeGreaterThanOrEqual(15);

    for (const file of files) {
      const rel = relFromShared(file);
      const tier = classifyTier(rel);
      const content = fs.readFileSync(file, 'utf8');
      const specs = extractRelativeImportSpecifiers(content);

      for (const spec of specs) {
        expect(
          spec.startsWith('.'),
          `${rel} must not import external/package modules, got: ${spec}`,
        ).toBe(true);
        expect(
          spec.endsWith('.js'),
          `${rel} must use NodeNext .js extension on relative import: ${spec}`,
        ).toBe(true);

        const targetAbs = resolveTsTarget(file, spec);
        expect(targetAbs, `Unresolved import ${spec} from ${rel}`).not.toBeNull();
        const targetRel = relFromShared(targetAbs!);
        const targetTier = classifyTier(targetRel);

        if (tier === 'tier0-contracts') {
          expect(targetTier, `Tier 0 ${rel} cannot import ${targetRel}`).toBe('tier0-contracts');
        } else if (tier === 'tier1-helpers') {
          const isExplicitBaziGuardHelperReuse =
            rel === 'engine/helpers/baziPolicyGuard.ts' && targetRel === 'engine/helpers/baziHelpers.ts';
          if (!isExplicitBaziGuardHelperReuse) {
            expect(targetTier, `Tier 1 helper ${rel} must ONLY import Tier 0 contracts, got ${targetRel}`).toBe(
              'tier0-contracts',
            );
          }
        } else if (tier === 'tier2-rules') {
          expect(
            ['tier0-contracts', 'tier1-helpers'],
            `Tier 2 rule ${rel} must ONLY import Tier 0 + Tier 1 (0 cross-rule imports), got ${targetRel}`,
          ).toContain(targetTier);
        } else if (tier === 'tier3-composer') {
          expect(
            ['tier0-contracts', 'tier1-helpers', 'tier2-rules', 'tier3-composer'],
            `Tier 3 composer ${rel} must ONLY import Tier 0..3, got ${targetRel}`,
          ).toContain(targetTier);
        }
      }
    }
  });

  it('has strictly 0 circular dependency cycles across shared/contracts/, shared/engine/, and root re-export shims', () => {
    const shimNames = [
      'groundedReadingTypes.ts',
      'auxiliaryRules.ts',
      'baziZbzqEvaluators.ts',
      'pairReadings.ts',
      'palaceContext.ts',
      'relationship.ts',
      'tanBienExpandedRules.ts',
      'tanBienWave3Rules.ts',
    ];
    const files = [
      ...walkTsFiles(CONTRACTS_DIR),
      ...walkTsFiles(ENGINE_DIR),
      ...shimNames.map((n) => path.join(SHARED_DIR, n)).filter((p) => fs.existsSync(p)),
    ];

    const graph = new Map<string, string[]>();
    for (const file of files) {
      const rel = relFromShared(file);
      const content = fs.readFileSync(file, 'utf8');
      const targets: string[] = [];
      for (const spec of extractRelativeImportSpecifiers(content)) {
        const resolved = resolveTsTarget(file, spec);
        if (resolved && resolved.startsWith(SHARED_DIR)) {
          targets.push(relFromShared(resolved));
        }
      }
      graph.set(rel, targets);
    }

    const visiting = new Set<string>();
    const visited = new Set<string>();
    const cycles: string[][] = [];

    function dfs(node: string, trail: string[]): void {
      visiting.add(node);
      for (const next of graph.get(node) ?? []) {
        if (visiting.has(next)) {
          const idx = trail.indexOf(next);
          cycles.push([...trail.slice(idx), next]);
        } else if (!visited.has(next) && graph.has(next)) {
          dfs(next, [...trail, next]);
        }
      }
      visiting.delete(node);
      visited.add(node);
    }

    for (const node of graph.keys()) {
      if (!visited.has(node)) dfs(node, [node]);
    }

    expect(cycles, `Found circular imports in shared/: ${JSON.stringify(cycles)}`).toEqual([]);
  });

  it('fivePalacesRules evaluates all 5 non-default palaces into PalaceReadingDetailV2 with exact parity & safety guards', async () => {
    const mod = await import('../../shared/engine/rules/fivePalacesRules.js');
    const {
      FIVE_PALACES_RULE_CATALOG,
      evaluateFivePalaceReading,
      evaluateFivePalaceDetailV2,
      evaluateAllFivePalacesDetailV2,
    } = mod;

    // Catalog invariants: >=270 rules across >=118 safe sections (Gen-16A Nô Bộc expansion), zero II.11 / II.13.3.46
    expect(FIVE_PALACES_RULE_CATALOG.length).toBeGreaterThanOrEqual(270);
    const uniqueSections = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.section));
    expect(uniqueSections.size).toBeGreaterThanOrEqual(118);
    expect(uniqueSections.has('II.13.3.46')).toBe(false);
    expect(FIVE_PALACES_RULE_CATALOG.some((r) => r.section.startsWith('II.11'))).toBe(false);

    const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
    const PALACES = [
      'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
      'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
    ] as const;

    const palacesByBranch = BRANCHES.map((branchVi, idx) => {
      const palaceName = PALACES[idx]!;
      const majorStars =
        palaceName === 'Phụ Mẫu'
          ? [{ name: 'Tử Vi', brightness: 'Miếu' }] // Ngọ requires idx 6, so let's test direct match below
          : [];
      return {
        branchIndex: idx,
        branchVi,
        palaceName,
        voChinhDieu: majorStars.length === 0,
        tuanTrung: false,
        trietLo: false,
        majorStars,
        minorStars: [] as { name: string; brightness?: string | null; sihuaTransform?: string | null }[],
        borrowedMajorStars: [] as { name: string; brightness?: string | null; sihuaTransform?: string | null }[],
      };
    });

    // Place concrete verified matches on all 5 palaces:
    // 1. Phụ Mẫu at Sửu (1): Thiên Phủ solo (TB-II.5.2.7-phu-suu-mui-mao-dau)
    palacesByBranch[1] = {
      ...palacesByBranch[1]!,
      voChinhDieu: false,
      majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu' }],
      minorStars: [{ name: 'Thiên Khôi' }],
    };
    // 2. Nô Bộc at Tỵ (5): Lộc Tồn (TB-II.9.2.3-loc-ton)
    palacesByBranch[5] = {
      ...palacesByBranch[5]!,
      voChinhDieu: false,
      majorStars: [{ name: 'Thiên Phủ', brightness: 'Đắc' }],
      minorStars: [{ name: 'Lộc Tồn' }],
    };
    // 3. Thiên Di at Ngọ (6): Tử Vi solo at Ngọ (TB-II.10.1-tu-vi-ngo)
    palacesByBranch[6] = {
      ...palacesByBranch[6]!,
      voChinhDieu: false,
      majorStars: [{ name: 'Tử Vi', brightness: 'Miếu' }],
    };
    // 4. Tử Tức at Dậu (9): Thái Âm solo at Dậu (Miếu)
    palacesByBranch[9] = {
      ...palacesByBranch[9]!,
      voChinhDieu: false,
      majorStars: [{ name: 'Thái Âm', brightness: 'Miếu' }],
    };
    // 5. Huynh Đệ at Hợi (11): Thiên Đồng solo at Hợi
    palacesByBranch[11] = {
      ...palacesByBranch[11]!,
      voChinhDieu: false,
      majorStars: [{ name: 'Thiên Đồng', brightness: 'Đắc' }],
    };

    const sheet = {
      silo: 'nam-phai' as const,
      isInvariantMasked: false,
      palacesByBranch,
    };

    for (const branchIdx of [1, 5, 6, 9, 11]) {
      const p = palacesByBranch[branchIdx]!;
      const legacy = evaluateFivePalaceReading(p, sheet);
      const v2 = evaluateFivePalaceDetailV2(p, sheet);

      expect(legacy.supported).toBe(true);
      expect(legacy.notes.length, `Expected matched rules for ${p.palaceName}`).toBeGreaterThan(0);
      expect(v2.supported).toBe(true);
      expect(v2.isFivePalaceSource).toBe(true);
      expect(v2.branchIndex).toBe(p.branchIndex);
      expect(v2.branchVi).toBe(p.branchVi);
      expect(v2.palaceName).toBe(p.palaceName);
      expect(v2.notes.length).toBe(legacy.notes.length);
      expect(v2.notes[0]?.id).toBe(legacy.notes[0]?.id);
      expect(v2.summaryVi.length).toBeGreaterThan(20);
      expect(v2.abstentionVi).toBeNull();
    }

    // Batch helper returns all 5 palaces keyed by branchIndex
    const allFive = evaluateAllFivePalacesDetailV2(sheet);
    expect(Object.keys(allFive).map(Number).sort((a, b) => a - b)).toEqual([1, 5, 6, 9, 11]);

    // Safety guard: Tật Ách NEVER emits grounded rules
    const tatAch = palacesByBranch[7]!;
    const tatRes = evaluateFivePalaceDetailV2(tatAch, sheet);
    expect(tatRes.supported).toBe(false);
    expect(tatRes.notes).toEqual([]);

    // Non-Nam-Phái silo guard
    const toanThuRes = evaluateFivePalaceDetailV2(palacesByBranch[1]!, { ...sheet, silo: 'toan-thu' });
    expect(toanThuRes.supported).toBe(true);
    expect(toanThuRes.notes).toEqual([]);
    expect(toanThuRes.abstentionVi).toContain('Nam Phái');

    // Unknown hour (invariant masked) guard
    const unknownRes = evaluateFivePalaceDetailV2(palacesByBranch[1]!, { ...sheet, isInvariantMasked: true });
    expect(unknownRes.supported).toBe(true);
    expect(unknownRes.notes).toEqual([]);
    expect(unknownRes.abstentionVi).toContain('giờ sinh');
  });
});
