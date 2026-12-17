import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function collectFilesRecursive(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesRecursive(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files.sort();
}

/**
 * Strip CSS block comments while preserving line counts, then verify that every
 * `color-mix(` value declaration resides inside a positive `@supports (... color-mix(...))` block.
 */
function findUnguardedColorMixLines(rawCss: string): Array<{ line: number; text: string }> {
  const cleaned = rawCss.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '));
  const lines = cleaned.split('\n');
  const unguarded: Array<{ line: number; text: string }> = [];

  let braceDepth = 0;
  const supportsDepthStack: number[] = [];
  let pendingSupports = false;

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx]!;
    const trimmed = line.trim();

    if (/^@supports\b/i.test(trimmed)) {
      const isPositiveColorMix =
        !/^@supports\s+not\b/i.test(trimmed) && /\bcolor-mix\s*\(/i.test(trimmed);
      if (isPositiveColorMix) {
        if (line.includes('{')) {
          supportsDepthStack.push(braceDepth + 1);
        } else {
          pendingSupports = true;
        }
      }
    } else if (/\bcolor-mix\s*\(/i.test(line) && supportsDepthStack.length === 0) {
      unguarded.push({ line: idx + 1, text: trimmed });
    }

    for (const ch of line) {
      if (ch === '{') {
        braceDepth += 1;
        if (pendingSupports) {
          supportsDepthStack.push(braceDepth);
          pendingSupports = false;
        }
      } else if (ch === '}') {
        while (
          supportsDepthStack.length > 0 &&
          supportsDepthStack[supportsDepthStack.length - 1] === braceDepth
        ) {
          supportsDepthStack.pop();
        }
        braceDepth = Math.max(0, braceDepth - 1);
      }
    }
  }

  return unguarded;
}

describe('XQC Hygiene Gate (Chrome 110 CSS Fallback, Zero-PII Differential & Zero-Sparkles)', () => {
  it('plainReading.css has zero unguarded color-mix() calls and ships dual-theme (Hoàng Giấy + Sơn Mài) fallbacks', () => {
    const cssPath = path.join(
      REPO_ROOT,
      'apps/web/src/components/plain-reading/plainReading.css',
    );
    const css = fs.readFileSync(cssPath, 'utf8');

    const unguarded = findUnguardedColorMixLines(css);
    expect(
      unguarded,
      `Found unguarded color-mix() in plainReading.css: ${JSON.stringify(unguarded)}`,
    ).toEqual([]);

    const colorMixDeclCount = (css.match(/background\s*:\s*color-mix\s*\(/gi) ?? []).length;
    expect(colorMixDeclCount).toBe(4);

    // Ensure both light (Hoàng Giấy) and dark ([data-theme="son-mai"]) fallback rules exist
    for (const selector of [
      '.vm-plain-action',
      '.vm-bazi-crosscheck-card',
      '.vm-tan-bien-context',
      '.vm-silo-scope-note',
      '.vm-ai-enhance-panel',
    ]) {
      expect(css).toContain(`[data-theme="son-mai"] ${selector}`);
      expect(css).toContain(`[data-scroll-theme="son-mai"] ${selector}`);
    }
  });

  it('tests/differential/ contains zero owner personal birth PII', () => {
    const diffDir = path.join(REPO_ROOT, 'tests/differential');
    const files = collectFilesRecursive(diffDir);
    expect(files.length).toBeGreaterThanOrEqual(3);

    const piiPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: 'owner full name (Unicode)', regex: /nguyễn\s+thanh\s+thế/iu },
      { label: 'owner full name (ASCII)', regex: /nguyen\s+thanh\s+the/i },
      { label: 'owner ISO birth date', regex: /2006[-/]0?8[-/]31/ },
      { label: 'owner structured birth date', regex: /"?year"?\s*:\s*2006[\s\S]{0,80}"?month"?\s*:\s*8[\s\S]{0,80}"?day"?\s*:\s*31/ },
      { label: 'owner birth time / TST', regex: /\b01:(?:45|49:46)\b/ },
      { label: 'owner birth province', regex: /thái\s+bình/iu },
    ];

    const hits: string[] = [];
    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      const rel = path.relative(REPO_ROOT, filePath).replace(/\\/g, '/');
      for (const { label, regex } of piiPatterns) {
        if (regex.test(content)) {
          hits.push(`${rel}: matched ${label}`);
        }
      }
    }

    expect(hits, `Owner birth PII detected in tests/differential/:\n${hits.join('\n')}`).toEqual([]);
  });

  it('zero Sparkles icon imports/usages or sparkle emojis remain in the 7 Track VM-7 components', () => {
    const ownedFiles = [
      'apps/web/src/components/DaiVanTimelineScrubber.tsx',
      'apps/web/src/components/MonthlyTransitTimeline.tsx',
      'apps/web/src/components/NumerologyConvergenceCard.tsx',
      'apps/web/src/components/StructuredPatternsPanel.tsx',
      'apps/web/src/components/expert/ExpertHandbookTab.tsx',
      'apps/web/src/components/plain-reading/ChapterAiEnhancementPanel.tsx',
      'apps/web/src/components/studio/HanVietGlossaryDrawer.tsx',
    ];

    for (const rel of ownedFiles) {
      const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      expect(src, `${rel} must not import or render Sparkles`).not.toMatch(/\bSparkles\b/);
      expect(src, `${rel} must not contain sparkle emoji`).not.toContain('✨');
    }
  });
});
