import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CORPUS_BLOCKED_PATTERNS,
  GROUNDED_READING_TOPICS,
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  buildExcerptUri,
  buildRuleUri,
  isBlockedCorpusId,
  parseCorpusUri,
} from '../../shared/contracts/index.js';

const REPO_ROOT = path.resolve(__dirname, '../..');
const CONTRACTS_DIR = path.join(REPO_ROOT, 'shared', 'contracts');
const ENGINE_DIR = path.join(REPO_ROOT, 'shared', 'engine');
const WEB_SRC_DIR = path.join(REPO_ROOT, 'apps', 'web', 'src');

function walkTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(fullPath));
    } else if (/\.(?:ts|tsx|mts|js|mjs)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function extractImportSpecifiers(source: string): string[] {
  const specs: string[] = [];
  const staticRegex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = staticRegex.exec(source)) !== null) {
    if (match[1]) specs.push(match[1]);
  }
  const dynamicRegex = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicRegex.exec(source)) !== null) {
    if (match[1]) specs.push(match[1]);
  }
  return specs;
}

function isWithinDir(targetPath: string, parentDir: string): boolean {
  const rel = path.relative(parentDir, targetPath);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

describe('ADR-001: shared/contracts architecture boundary & vanmenh:// registry', () => {
  it('exists with all 5 required contract modules and stays lightweight', () => {
    const required = [
      'groundedReadingTypes.ts',
      'readingDocument.ts',
      'birthInput.ts',
      'corpusRegistry.ts',
      'index.ts',
    ];
    for (const file of required) {
      expect(fs.existsSync(path.join(CONTRACTS_DIR, file)), `Missing shared/contracts/${file}`).toBe(true);
    }
    expect(READING_DOCUMENT_SCHEMA_VERSION).toBe('2.0.0');
    expect(READING_CHAPTER_IDS).toEqual(['ban-than', 'nghe', 'tai-dien', 'tinh-cam', 'tat-ach', 'theo-nam']);
    expect(GROUNDED_READING_TOPICS).toContain('ban-than');
  });

  it('has zero imports outside shared/contracts/ (no shared/engine, api, or sovana-*)', () => {
    const files = walkTsFiles(CONTRACTS_DIR);
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const imports = extractImportSpecifiers(content);
      for (const spec of imports) {
        expect(spec.startsWith('./'), `shared/contracts file ${path.basename(file)} must only import sibling contract files, got: ${spec}`).toBe(true);
        const resolved = path.resolve(path.dirname(file), spec);
        expect(
          isWithinDir(resolved, CONTRACTS_DIR),
          `shared/contracts file ${path.basename(file)} escaped shared/contracts/ via ${spec}`,
        ).toBe(true);
      }
    }
  });

  it('forbids apps/web/src/ from importing shared/engine/', () => {
    const webFiles = walkTsFiles(WEB_SRC_DIR);
    expect(webFiles.length).toBeGreaterThan(0);
    for (const file of webFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const imports = extractImportSpecifiers(content);
      for (const spec of imports) {
        if (spec.startsWith('.')) {
          const resolved = path.resolve(path.dirname(file), spec);
          expect(
            isWithinDir(resolved, ENGINE_DIR),
            `Browser file ${path.relative(REPO_ROOT, file)} must NEVER import shared/engine/: ${spec}`,
          ).toBe(false);
        } else {
          expect(
            spec,
            `Browser file ${path.relative(REPO_ROOT, file)} must NEVER import shared/engine/: ${spec}`,
          ).not.toMatch(/shared\/engine/);
        }
      }
    }
  });

  it('blocks II.11.*, II.13.3.46, III.3.2.16-18, TB-prefixed blocked IDs, and raw VM-* IDs in vanmenh:// corpus registry', () => {
    expect(CORPUS_BLOCKED_PATTERNS.length).toBeGreaterThanOrEqual(4);

    const blockedIds = [
      'II.11',
      'II.11.1',
      'II.11.4.2',
      'TB-II.11.2',
      'II.13.3.46',
      'TB-II.13.3.46',
      'III.3.2.16',
      'III.3.2.17',
      'III.3.2.18',
      'TB-III.3.2.16',
      'VM-CT-001',
      'VM-PT-019',
    ];
    for (const id of blockedIds) {
      expect(isBlockedCorpusId(id), `Expected blocked corpus ID: ${id}`).toBe(true);
      expect(() => buildExcerptUri(id)).toThrow();
      expect(() => buildRuleUri(id)).toThrow();
    }

    const allowedIds = ['II.8.4', 'II.14.12', 'TB-W3-01', 'ZBZQ-01'];
    for (const id of allowedIds) {
      expect(isBlockedCorpusId(id), `Expected allowed corpus ID: ${id}`).toBe(false);
      expect(buildExcerptUri(id)).toBe(`vanmenh://excerpts/${encodeURIComponent(id)}`);
      expect(buildRuleUri(id)).toBe(`vanmenh://rules/${encodeURIComponent(id)}`);
      expect(parseCorpusUri(buildExcerptUri(id))).toEqual({ kind: 'excerpts', id });
      expect(parseCorpusUri(buildRuleUri(id))).toEqual({ kind: 'rules', id });
    }

    expect(parseCorpusUri('vanmenh://excerpts/II.11.2')).toBeNull();
    expect(parseCorpusUri('vanmenh://rules/VM-CT-001')).toBeNull();
    expect(parseCorpusUri('https://example.com/foo')).toBeNull();
  });
});
