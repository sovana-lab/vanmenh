import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..');

interface CssDeclaration {
  prop: string;
  value: string;
  line: number;
}

interface CssRuleNode {
  type: 'rule';
  selector: string;
  declarations: CssDeclaration[];
  line: number;
}

interface CssAtRuleNode {
  type: 'atrule';
  name: string;
  prelude: string;
  children: CssNode[];
  line: number;
}

type CssNode = CssRuleNode | CssAtRuleNode;

interface ColorMixViolation {
  file: string;
  line: number;
  selector: string;
  prop: string;
  value: string;
  reason: string;
}

function collectCssFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectCssFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.css')) {
      results.push(full);
    }
  }
  return results.sort();
}

/**
 * Replace CSS comments with whitespace while preserving exact newline counts
 * so every parsed node and declaration reports accurate 1-based line numbers.
 */
function stripCommentsPreservingLines(css: string): string {
  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;

  while (i < css.length) {
    const ch = css[i]!;
    const next = css[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < css.length) {
        if (css[i] === '*' && css[i + 1] === '/') {
          out += '  ';
          i += 2;
          break;
        }
        out += css[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

function splitSelectorList(selector: string): string[] {
  const parts: string[] = [];
  let buf = '';
  let depthParen = 0;
  let depthBracket = 0;
  let quote: string | null = null;

  for (let i = 0; i < selector.length; i += 1) {
    const ch = selector[i]!;
    if (quote) {
      buf += ch;
      if (ch === '\\' && i + 1 < selector.length) {
        buf += selector[i + 1]!;
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === '(') {
      depthParen += 1;
      buf += ch;
    } else if (ch === ')') {
      depthParen = Math.max(0, depthParen - 1);
      buf += ch;
    } else if (ch === '[') {
      depthBracket += 1;
      buf += ch;
    } else if (ch === ']') {
      depthBracket = Math.max(0, depthBracket - 1);
      buf += ch;
    } else if (ch === ',' && depthParen === 0 && depthBracket === 0) {
      const normalized = normalizeWhitespace(buf);
      if (normalized) parts.push(normalized);
      buf = '';
    } else {
      buf += ch;
    }
  }
  const trailing = normalizeWhitespace(buf);
  if (trailing) parts.push(trailing);
  return parts;
}

function countLineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source[i] === '\n') line += 1;
  }
  return line;
}

function parseDeclarations(block: string, baseOffset: number, fullSource: string): CssDeclaration[] {
  const decls: CssDeclaration[] = [];
  let start = 0;
  let depthParen = 0;
  let depthBracket = 0;
  let quote: string | null = null;

  const pushSegment = (segStart: number, segEnd: number) => {
    const raw = block.slice(segStart, segEnd);
    const trimmed = raw.trim();
    if (!trimmed) return;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) return;
    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = normalizeWhitespace(trimmed.slice(colonIdx + 1));
    if (!prop || !value) return;
    const leadingWs = raw.length - raw.trimStart().length;
    decls.push({
      prop,
      value,
      line: countLineAt(fullSource, baseOffset + segStart + leadingWs),
    });
  };

  for (let i = 0; i < block.length; i += 1) {
    const ch = block[i]!;
    if (quote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(') {
      depthParen += 1;
    } else if (ch === ')') {
      depthParen = Math.max(0, depthParen - 1);
    } else if (ch === '[') {
      depthBracket += 1;
    } else if (ch === ']') {
      depthBracket = Math.max(0, depthBracket - 1);
    } else if (ch === ';' && depthParen === 0 && depthBracket === 0) {
      pushSegment(start, i);
      start = i + 1;
    }
  }
  pushSegment(start, block.length);
  return decls;
}

function parseCssNodes(source: string, startIndex = 0, endIndex = source.length): CssNode[] {
  const nodes: CssNode[] = [];
  let i = startIndex;

  while (i < endIndex) {
    while (i < endIndex && /\s/.test(source[i]!)) i += 1;
    if (i >= endIndex) break;

    const headerStart = i;
    let depthParen = 0;
    let depthBracket = 0;
    let quote: string | null = null;
    let braceOpen = -1;
    let semiPos = -1;

    while (i < endIndex) {
      const ch = source[i]!;
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        i += 1;
        continue;
      }
      if (ch === '(') depthParen += 1;
      else if (ch === ')') depthParen = Math.max(0, depthParen - 1);
      else if (ch === '[') depthBracket += 1;
      else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1);
      else if (ch === '{' && depthParen === 0 && depthBracket === 0) {
        braceOpen = i;
        break;
      } else if (ch === ';' && depthParen === 0 && depthBracket === 0) {
        semiPos = i;
        break;
      }
      i += 1;
    }

    if (semiPos !== -1) {
      i = semiPos + 1;
      continue;
    }
    if (braceOpen === -1) break;

    const header = normalizeWhitespace(source.slice(headerStart, braceOpen));
    const headerLine = countLineAt(source, headerStart);

    // Find matching closing brace for braceOpen
    let depthBrace = 1;
    let j = braceOpen + 1;
    quote = null;
    while (j < endIndex && depthBrace > 0) {
      const ch = source[j]!;
      if (quote) {
        if (ch === '\\') {
          j += 2;
          continue;
        }
        if (ch === quote) quote = null;
        j += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '{') {
        depthBrace += 1;
      } else if (ch === '}') {
        depthBrace -= 1;
      }
      j += 1;
    }

    const bodyStart = braceOpen + 1;
    const bodyEnd = j - 1;
    i = j;

    if (header.startsWith('@')) {
      const spaceIdx = header.search(/\s/);
      const name = (spaceIdx === -1 ? header.slice(1) : header.slice(1, spaceIdx)).toLowerCase();
      const prelude = spaceIdx === -1 ? '' : normalizeWhitespace(header.slice(spaceIdx + 1));

      // Nested-rule at-rules vs declaration-only at-rules (@font-face, @theme, @page)
      const isNestedAtRule = [
        'media',
        'supports',
        'layer',
        'container',
        'scope',
        'document',
        'starting-style',
        'keyframes',
        '-webkit-keyframes',
      ].includes(name);

      nodes.push({
        type: 'atrule',
        name,
        prelude,
        children: isNestedAtRule ? parseCssNodes(source, bodyStart, bodyEnd) : [],
        line: headerLine,
      });
    } else if (header) {
      const body = source.slice(bodyStart, bodyEnd);
      nodes.push({
        type: 'rule',
        selector: header,
        declarations: parseDeclarations(body, bodyStart, source),
        line: headerLine,
      });
    }
  }

  return nodes;
}

function isPositiveColorMixSupports(atRule: CssAtRuleNode): boolean {
  if (atRule.name !== 'supports') return false;
  if (!/\bcolor-mix\s*\(/i.test(atRule.prelude)) return false;
  // Reject negated `@supports not (...color-mix(...))` blocks
  if (/^\s*not\b/i.test(atRule.prelude)) return false;
  return true;
}

function hasColorMix(value: string): boolean {
  return /\bcolor-mix\s*\(/i.test(value);
}

export function auditCssColorMixFallbacks(
  rawCss: string,
  fileLabel = '<inline>',
): {
  totalColorMixDecls: number;
  totalColorMixCalls: number;
  guardedBySupportsDecls: number;
  violations: ColorMixViolation[];
} {
  const cleaned = stripCommentsPreservingLines(rawCss);
  const ast = parseCssNodes(cleaned);

  // Collect all non-color-mix declarations outside `@supports (... color-mix(...))`
  // indexed by `${mediaScope}::${singleSelector}::${prop}`
  const outsideFallbacks = new Set<string>();

  const collectOutside = (nodes: CssNode[], mediaStack: string[], insideColorMixSupports: boolean) => {
    for (const node of nodes) {
      if (node.type === 'atrule') {
        const nextInside = insideColorMixSupports || isPositiveColorMixSupports(node);
        const nextMedia =
          node.name === 'media' ? [...mediaStack, node.prelude] : mediaStack;
        collectOutside(node.children, nextMedia, nextInside);
      } else if (!insideColorMixSupports) {
        const mediaKey = mediaStack.join(' && ');
        const selectors = splitSelectorList(node.selector);
        for (const decl of node.declarations) {
          if (!hasColorMix(decl.value)) {
            for (const sel of selectors) {
              outsideFallbacks.add(`${mediaKey}::${sel}::${decl.prop}`);
            }
          }
        }
      }
    }
  };
  collectOutside(ast, [], false);

  let totalColorMixDecls = 0;
  let totalColorMixCalls = 0;
  let guardedBySupportsDecls = 0;
  let supportsPreludeColorMixCalls = 0;
  const violations: ColorMixViolation[] = [];

  const walk = (nodes: CssNode[], mediaStack: string[], insideColorMixSupports: boolean) => {
    for (const node of nodes) {
      if (node.type === 'atrule') {
        if (node.name === 'supports') {
          supportsPreludeColorMixCalls += (node.prelude.match(/\bcolor-mix\s*\(/gi) ?? []).length;
        }
        const nextInside = insideColorMixSupports || isPositiveColorMixSupports(node);
        const nextMedia =
          node.name === 'media' ? [...mediaStack, node.prelude] : mediaStack;
        walk(node.children, nextMedia, nextInside);
        continue;
      }

      const mediaKey = mediaStack.join(' && ');
      const selectors = splitSelectorList(node.selector);

      for (let idx = 0; idx < node.declarations.length; idx += 1) {
        const decl = node.declarations[idx]!;
        const callMatches = decl.value.match(/\bcolor-mix\s*\(/gi);
        if (!callMatches || callMatches.length === 0) continue;
        totalColorMixDecls += 1;
        totalColorMixCalls += callMatches.length;

        // Pass Condition 1: Immediately preceding same-property non-color-mix fallback declaration
        const prev = idx > 0 ? node.declarations[idx - 1] : undefined;
        const hasImmediatePrecedingFallback =
          prev !== undefined && prev.prop === decl.prop && !hasColorMix(prev.value);

        // Pass Condition 2: Inside positive `@supports (... color-mix(...))` with a matching outside fallback
        const hasOutsideFallbackForAllSelectors =
          insideColorMixSupports &&
          selectors.length > 0 &&
          selectors.every((sel) => outsideFallbacks.has(`${mediaKey}::${sel}::${decl.prop}`));

        if (hasOutsideFallbackForAllSelectors) {
          guardedBySupportsDecls += 1;
        }

        if (!hasImmediatePrecedingFallback && !hasOutsideFallbackForAllSelectors) {
          violations.push({
            file: fileLabel,
            line: decl.line,
            selector: node.selector,
            prop: decl.prop,
            value: decl.value,
            reason: insideColorMixSupports
              ? `Inside @supports(color-mix) but missing matching outside '${decl.prop}' fallback for selector '${node.selector}'`
              : `Missing immediately preceding '${decl.prop}' fallback or @supports (color: color-mix(...)) guard with outside fallback`,
          });
        }
      }
    }
  };
  walk(ast, [], false);

  // Defense-in-depth: fail loudly if any color-mix() call in the file escaped AST parsing
  const rawTotalColorMixCalls = (cleaned.match(/\bcolor-mix\s*\(/gi) ?? []).length;
  const accountedCalls = totalColorMixCalls + supportsPreludeColorMixCalls;
  if (accountedCalls !== rawTotalColorMixCalls) {
    violations.push({
      file: fileLabel,
      line: 1,
      selector: '<unparsed>',
      prop: '<unknown>',
      value: '',
      reason: `Parser accounted for ${accountedCalls} color-mix() call(s), but raw CSS contains ${rawTotalColorMixCalls}`,
    });
  }

  return { totalColorMixDecls, totalColorMixCalls, guardedBySupportsDecls, violations };
}

describe('Gen-18D Android Chrome 110 (color-mix=false) CSS Fallback Parity Gate', () => {
  it('auditor accurately catches unguarded color-mix() and accepts valid fallback patterns', () => {
    // 1. Bare unguarded color-mix() must fail
    const bare = auditCssColorMixFallbacks(`
      .card {
        background: color-mix(in srgb, var(--bg) 50%, transparent);
      }
    `);
    expect(bare.totalColorMixDecls).toBe(1);
    expect(bare.violations).toHaveLength(1);

    // 2. Different preceding property must fail
    const wrongPrevProp = auditCssColorMixFallbacks(`
      .card {
        color: #fff;
        background: color-mix(in srgb, var(--bg) 50%, transparent);
      }
    `);
    expect(wrongPrevProp.violations).toHaveLength(1);

    // 3. @supports(color-mix) without outside fallback must fail
    const supportsNoFallback = auditCssColorMixFallbacks(`
      @supports (color: color-mix(in srgb, red, blue)) {
        .card {
          border-color: color-mix(in srgb, var(--border) 55%, transparent);
        }
      }
    `);
    expect(supportsNoFallback.violations).toHaveLength(1);

    // 4. Negated @supports not (color-mix) must fail
    const negatedSupports = auditCssColorMixFallbacks(`
      .card { border-color: rgba(255, 0, 0, 0.5); }
      @supports not (color: color-mix(in srgb, red, blue)) {
        .card { border-color: color-mix(in srgb, var(--border) 55%, transparent); }
      }
    `);
    expect(negatedSupports.violations).toHaveLength(1);

    // 5. Immediately preceding same-property fallback passes
    const inlineFallback = auditCssColorMixFallbacks(`
      .card {
        background: rgba(140, 98, 31, 0.04);
        background: color-mix(in srgb, var(--astral-gold) 4%, transparent);
      }
    `);
    expect(inlineFallback.totalColorMixDecls).toBe(1);
    expect(inlineFallback.violations).toHaveLength(0);

    // 6. Outside fallback + positive @supports (color: color-mix(...)) passes
    const supportsWithFallback = auditCssColorMixFallbacks(`
      .card {
        border-color: rgba(240, 125, 136, 0.55);
      }
      @supports (color: color-mix(in srgb, red, blue)) {
        .card {
          border-color: color-mix(in srgb, var(--west-rose) 55%, transparent);
        }
      }
    `);
    expect(supportsWithFallback.totalColorMixDecls).toBe(1);
    expect(supportsWithFallback.violations).toHaveLength(0);
  });

  it('every color-mix() declaration across ALL apps/web/src/**/*.css files has a Chrome 110 fallback', () => {
    const cssFiles = collectCssFiles(SRC_ROOT);
    expect(cssFiles.length).toBeGreaterThanOrEqual(10);

    let totalAuditedDecls = 0;
    const allViolations: ColorMixViolation[] = [];

    for (const filePath of cssFiles) {
      const rel = path.relative(SRC_ROOT, filePath).replace(/\\/g, '/');
      const css = fs.readFileSync(filePath, 'utf8');
      const { totalColorMixDecls, violations } = auditCssColorMixFallbacks(css, rel);
      totalAuditedDecls += totalColorMixDecls;
      allViolations.push(...violations);
    }

    expect(totalAuditedDecls).toBeGreaterThanOrEqual(12);
    expect(
      allViolations,
      allViolations
        .map((v) => `${v.file}:${v.line} (${v.selector}) ${v.prop}: ${v.reason}`)
        .join('\n'),
    ).toEqual([]);
  });

  it('motto-shimmer.css guards all color-mix() inside @supports with dual-theme (Hoàng Giấy + Sơn Mài) fallbacks', () => {
    const cssPath = path.join(SRC_ROOT, 'styles/motto-shimmer.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    const { totalColorMixDecls, totalColorMixCalls, guardedBySupportsDecls, violations } =
      auditCssColorMixFallbacks(css, 'styles/motto-shimmer.css');

    // 3 declarations (light background, dark background, dark box-shadow) using 4 color-mix() calls,
    // all strictly guarded by @supports so Chrome 110 avoids CSS var() IACVT
    expect(totalColorMixDecls).toBe(3);
    expect(totalColorMixCalls).toBe(4);
    expect(guardedBySupportsDecls).toBe(3);
    expect(violations).toEqual([]);

    // Confirm both Hoàng Giấy light and Sơn Mài dark fallbacks exist outside @supports
    expect(css).toContain('rgba(247, 239, 224, 0.72)');
    expect(css).toContain('rgba(18, 14, 11, 0.66)');
    expect(css).toContain('rgba(18, 14, 11, 0.84)');
    expect(css).toContain('inset 0 0 28px rgba(11, 9, 7, 0.78)');
    expect(css).toContain('@supports (color: color-mix(in srgb, red, blue))');
  });

  it('west.css guards all 5 color-mix() declarations inside @supports with Celestial dark & Almanac light fallback tokens', () => {
    const cssPath = path.join(SRC_ROOT, 'west/west.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    const { totalColorMixDecls, totalColorMixCalls, guardedBySupportsDecls, violations } =
      auditCssColorMixFallbacks(css, 'west/west.css');

    expect(totalColorMixDecls).toBe(5);
    expect(totalColorMixCalls).toBe(5);
    expect(guardedBySupportsDecls).toBe(5);
    expect(violations).toEqual([]);

    // Dark Celestial fallback tokens
    expect(css).toContain('--west-header-bg: rgba(17, 24, 41, 0.88);');
    expect(css).toContain('--west-gold-hover: rgba(214, 180, 111, 0.077);');
    expect(css).toContain('--west-rose-border: rgba(240, 125, 136, 0.55);');
    expect(css).toContain('--west-emerald-border: rgba(95, 209, 165, 0.55);');
    expect(css).toContain('--west-azure-border: rgba(109, 168, 255, 0.55);');

    // Light Almanac fallback tokens
    expect(css).toContain('--west-header-bg: rgba(251, 248, 241, 0.88);');
    expect(css).toContain('--west-gold-hover: rgba(125, 87, 23, 0.0605);');
    expect(css).toContain('--west-rose-border: rgba(159, 45, 59, 0.55);');
    expect(css).toContain('--west-emerald-border: rgba(22, 104, 76, 0.55);');
    expect(css).toContain('--west-azure-border: rgba(29, 79, 153, 0.55);');

    expect(css).toContain('@supports (color: color-mix(in srgb, red, blue))');
  });

  it('plainReading.css guards all 4 color-mix() declarations inside @supports with dual-theme (Hoàng Giấy + Sơn Mài) fallbacks', () => {
    const cssPath = path.join(SRC_ROOT, 'components/plain-reading/plainReading.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    const { totalColorMixDecls, totalColorMixCalls, guardedBySupportsDecls, violations } =
      auditCssColorMixFallbacks(css, 'components/plain-reading/plainReading.css');

    expect(totalColorMixDecls).toBe(4);
    expect(totalColorMixCalls).toBe(4);
    expect(guardedBySupportsDecls).toBe(4);
    expect(violations).toEqual([]);

    // Hoàng Giấy light fallbacks outside @supports
    expect(css).toContain('rgba(168, 38, 22, 0.035)');
    expect(css).toContain('rgba(140, 98, 31, 0.04)');
    expect(css).toContain('rgba(140, 98, 31, 0.03)');

    // Sơn Mài dark fallbacks outside @supports
    expect(css).toContain('[data-theme="son-mai"] .vm-plain-action');
    expect(css).toContain('[data-theme="son-mai"] .vm-bazi-crosscheck-card');
    expect(css).toContain('[data-theme="son-mai"] .vm-tan-bien-context');
    expect(css).toContain('[data-theme="son-mai"] .vm-silo-scope-note');
    expect(css).toContain('[data-theme="son-mai"] .vm-ai-enhance-panel');
    expect(css).toContain('rgba(200, 50, 25, 0.035)');
    expect(css).toContain('rgba(216, 179, 101, 0.04)');
    expect(css).toContain('rgba(216, 179, 101, 0.03)');

    expect(css).toContain('@supports (color: color-mix(in srgb, red, blue))');
  });
});
