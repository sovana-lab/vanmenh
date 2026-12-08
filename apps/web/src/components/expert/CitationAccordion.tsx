import { useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronUp } from 'lucide-react';
import type { WebExpertCitation, WebExpertFocusPalaceProof } from '../../types/viewModels';

export interface CitationAccordionProps {
  label?: string;
  focusPalaces?: WebExpertFocusPalaceProof[];
  matchedPatterns?: Array<{
    nameVi: string;
    hanziOriginal: string;
    statusVi: string;
    classicalSource: string;
  }>;
  citations: WebExpertCitation[];
  forceOpen?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
}

export function CitationAccordion({
  label,
  focusPalaces = [],
  matchedPatterns = [],
  citations,
  forceOpen = false,
  onSelectBranch,
}: CitationAccordionProps) {
  const [localOpen, setLocalOpen] = useState(false);
  const isOpen = forceOpen || localOpen;

  if (focusPalaces.length === 0 && matchedPatterns.length === 0 && citations.length === 0) {
    return null;
  }

  const toggleLabel =
    label ??
    `Tầng 2 · Căn cứ sao & nguồn cổ thư (${citations.length} trích dẫn${focusPalaces.length > 0 ? ` · ${focusPalaces.length} cung` : ''})`;

  return (
    <div className="mt-4 border-t border-dashed border-[var(--border-strong)] pt-3">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setLocalOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3.5 py-2 text-left text-sm font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <BookOpenCheck size={16} strokeWidth={1.7} aria-hidden="true" />
          <span>{toggleLabel}</span>
        </span>
        {isOpen ? (
          <ChevronUp size={16} strokeWidth={1.7} aria-hidden="true" />
        ) : (
          <ChevronDown size={16} strokeWidth={1.7} aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="mt-3 flex flex-col gap-3 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5">
          {focusPalaces.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Căn cứ tinh đẩu
              </div>
              {focusPalaces.map((fp) => (
                <div
                  key={`${fp.palaceName}-${fp.branchIndex}-${fp.relationVi}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
                >
                  <div>
                    <strong className="text-[var(--ink-deep)]">
                      {fp.relationVi}: Cung {fp.palaceName} ({fp.branchVi})
                    </strong>
                    {fp.keyStars.length > 0 && (
                      <span> · Sao chính/phụ: {fp.keyStars.join(', ')}</span>
                    )}
                    {fp.tuanTriet.length > 0 && (
                      <span className="font-semibold text-[var(--vermilion-ink)]">
                        {' '}· {fp.tuanTriet.join(' / ')}
                      </span>
                    )}
                    {fp.sihuaTags.length > 0 && (
                      <span className="font-semibold text-[var(--astral-gold-ink)]">
                        {' '}· {fp.sihuaTags.join(', ')}
                      </span>
                    )}
                  </div>
                  {onSelectBranch && fp.branchIndex >= 0 && (
                    <button
                      type="button"
                      onClick={() => onSelectBranch(fp.branchIndex)}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      Soi cung này
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {matchedPatterns.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Cách cục kinh điển ứng hợp
              </div>
              {matchedPatterns.map((pat) => (
                <div
                  key={`${pat.nameVi}-${pat.classicalSource}`}
                  className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
                >
                  <strong className="text-[var(--ink-deep)]">{pat.nameVi}</strong>
                  {pat.hanziOriginal ? <span lang="zh-Hant"> ({pat.hanziOriginal})</span> : null}
                  <span> · {pat.statusVi}</span>
                  <div className="mt-1 text-xs text-[var(--ink-muted)]">Nguồn: {pat.classicalSource}</div>
                </div>
              ))}
            </div>
          )}

          {citations.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Trích dẫn nguồn cổ thư
              </div>
              {citations.map((c, idx) => (
                <div
                  key={`${c.sourceVi}-${idx}`}
                  className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
                >
                  <div className="mb-1 text-xs font-bold text-[var(--astral-gold-ink)]">
                    {c.sourceVi}
                    {typeof c.rarityPct === 'number' ? ` · Tỷ lệ hiếm ~${c.rarityPct.toFixed(1)}%` : ''}
                  </div>
                  {c.hanziOriginal && (
                    <div lang="zh-Hant" className="mb-1 text-xs text-[var(--ink-muted)]">
                      「{c.hanziOriginal}」
                    </div>
                  )}
                  <div className="text-[var(--ink-deep)]">{c.quoteVi}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
