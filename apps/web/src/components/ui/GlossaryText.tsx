import * as React from 'react';
import { cn } from '../../lib/cn';
import type { GlossaryEntry } from '../../lib/hanVietGlossary';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

type GlossaryModule = typeof import('../../lib/hanVietGlossary');

let glossaryModule: GlossaryModule | null = null;
let glossaryModulePromise: Promise<GlossaryModule> | null = null;
let cachedInlineIndex: {
  phraseToEntry: Map<string, GlossaryEntry>;
  matcher: RegExp | null;
} | null = null;
let cachedCategoryLabelMap: ReadonlyMap<string, string> | null = null;

function loadGlossaryModule(): Promise<GlossaryModule> {
  if (glossaryModule) return Promise.resolve(glossaryModule);
  if (!glossaryModulePromise) {
    glossaryModulePromise = import('../../lib/hanVietGlossary')
      .then((mod) => {
        glossaryModule = mod;
        return mod;
      })
      .catch((err) => {
        glossaryModulePromise = null;
        throw err;
      });
  }
  return glossaryModulePromise;
}

// Preload module reference once in Vitest without compiling INLINE_INDEX until tokenizeGlossaryText runs;
// Vite replaces import.meta.env.PROD with true and Rollup tree-shakes this out of production builds.
if (
  !import.meta.env.PROD &&
  import.meta.env.MODE === 'test' &&
  !(globalThis as { __VM_DISABLE_TEST_GLOSSARY_PRELOAD__?: boolean })
    .__VM_DISABLE_TEST_GLOSSARY_PRELOAD__
) {
  glossaryModule = await import('../../lib/hanVietGlossary');
}

export interface GlossaryTextProps {
  text: string;
  enabled?: boolean;
  className?: string;
}

type TextSegment =
  | { kind: 'plain'; text: string }
  | { kind: 'term'; text: string; entry: GlossaryEntry };

const WORD_CHAR_RE = /[\p{L}\p{N}]/u;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getCategoryLabelMap(mod: GlossaryModule): ReadonlyMap<string, string> {
  if (!cachedCategoryLabelMap) {
    cachedCategoryLabelMap = new Map(
      mod.GLOSSARY_CATEGORIES.map((c) => [c.id, c.shortLabelVi]),
    );
  }
  return cachedCategoryLabelMap;
}

function getInlineIndex(mod: GlossaryModule): {
  phraseToEntry: Map<string, GlossaryEntry>;
  matcher: RegExp | null;
} {
  if (cachedInlineIndex) return cachedInlineIndex;

  const phraseToEntry = new Map<string, GlossaryEntry>();
  const phrases: string[] = [];

  for (const entry of mod.HAN_VIET_GLOSSARY) {
    const candidates = entry.inlineTerms ?? [entry.term, ...(entry.aliases ?? [])];
    for (const raw of candidates) {
      const phrase = raw.trim();
      if (phrase.length < 3) continue;
      const lower = phrase.toLocaleLowerCase('vi');
      if (!phraseToEntry.has(lower)) {
        phraseToEntry.set(lower, entry);
        phrases.push(phrase);
      }
    }
  }

  phrases.sort((a, b) => b.length - a.length);
  const pattern = phrases.map(escapeRegExp).join('|');
  const matcher = pattern ? new RegExp(pattern, 'giu') : null;
  cachedInlineIndex = { phraseToEntry, matcher };
  return cachedInlineIndex;
}

function tokenizeGlossaryText(text: string, mod: GlossaryModule): TextSegment[] {
  const { phraseToEntry, matcher } = getInlineIndex(mod);
  if (!text || !matcher) {
    return [{ kind: 'plain', text }];
  }

  const regex = new RegExp(matcher.source, matcher.flags);
  const segments: TextSegment[] = [];
  const seenEntryIds = new Set<string>();
  let cursor = 0;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const matched = match[0];
    const start = match.index;
    const end = start + matched.length;

    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    if ((before && WORD_CHAR_RE.test(before)) || (after && WORD_CHAR_RE.test(after))) {
      continue;
    }

    const entry = phraseToEntry.get(matched.toLocaleLowerCase('vi'));
    if (!entry || seenEntryIds.has(entry.id)) {
      continue;
    }

    seenEntryIds.add(entry.id);
    if (start > cursor) {
      segments.push({ kind: 'plain', text: text.slice(cursor, start) });
    }
    segments.push({ kind: 'term', text: matched, entry });
    cursor = end;
  }

  if (cursor === 0) {
    return [{ kind: 'plain', text }];
  }
  if (cursor < text.length) {
    segments.push({ kind: 'plain', text: text.slice(cursor) });
  }
  return segments;
}

export function GlossaryText({ text, enabled = true, className }: GlossaryTextProps) {
  const [loadedModule, setLoadedModule] = React.useState<GlossaryModule | null>(() =>
    enabled ? glossaryModule : null,
  );

  React.useEffect(() => {
    if (!enabled) return;
    if (glossaryModule) {
      if (loadedModule !== glossaryModule) {
        setLoadedModule(glossaryModule);
      }
      return;
    }
    let cancelled = false;
    void loadGlossaryModule()
      .then((mod) => {
        if (!cancelled) {
          setLoadedModule(mod);
        }
      })
      .catch(() => {
        // Non-fatal: keep plain text visible and allow retry on next mount/update
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, loadedModule]);

  const segments = React.useMemo(
    () => (enabled && loadedModule ? tokenizeGlossaryText(text, loadedModule) : null),
    [text, enabled, loadedModule],
  );

  if (!enabled || !loadedModule || !segments || (segments.length === 1 && segments[0].kind === 'plain')) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  const categoryLabelMap = getCategoryLabelMap(loadedModule);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.kind === 'plain') {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        }
        const { entry } = seg;
        const catLabel = categoryLabelMap.get(entry.category) ?? 'Thuật ngữ';
        return (
          <Popover key={`${entry.id}-${idx}`}>
            <PopoverTrigger asChild>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Giải thích thuật ngữ ${seg.text}`}
                className={cn(
                  'vm-glossary-trigger inline cursor-pointer rounded-[2px] border-0 border-b border-dotted border-[var(--vermilion-ink)]/65 bg-transparent p-0 font-inherit text-inherit transition-colors',
                  'hover:border-[var(--vermilion-ink)] hover:text-[var(--vermilion-ink)]',
                  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring-ink)]',
                )}
              >
                {seg.text}
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              onClick={(e) => e.stopPropagation()}
              className="w-72 border-[var(--border-fine)] bg-[var(--bg-surface)] p-3.5 text-left text-[var(--ink-deep)]"
            >
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-fine)]">
                <span className="font-display text-sm font-bold text-[var(--ink-deep)]">
                  {entry.term}
                </span>
                <span className="rounded-sm bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-secondary)]">
                  {catLabel}
                </span>
              </div>
              <p className="mt-2 mb-0 text-[13px] leading-relaxed text-[var(--ink-deep)]">
                {entry.shortMeaningVi}
              </p>
              <p className="mt-1.5 mb-0 rounded-sm bg-[var(--bg-recessed)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {entry.everydayExampleVi}
              </p>
            </PopoverContent>
          </Popover>
        );
      })}
    </span>
  );
}
