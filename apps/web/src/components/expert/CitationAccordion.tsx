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
    <div className="vm-citation-box">
      <button
        type="button"
        className="vm-citation-toggle"
        aria-expanded={isOpen}
        onClick={() => setLocalOpen((prev) => !prev)}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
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
        <div className="vm-citation-body">
          {focusPalaces.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)' }}>
                Căn cứ tinh đẩu
              </div>
              {focusPalaces.map((fp) => (
                <div
                  key={`${fp.palaceName}-${fp.branchIndex}-${fp.relationVi}`}
                  className="vm-citation-item"
                  style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem' }}
                >
                  <div>
                    <strong style={{ color: 'var(--ink-deep)' }}>
                      {fp.relationVi}: Cung {fp.palaceName} ({fp.branchVi})
                    </strong>
                    {fp.keyStars.length > 0 && (
                      <span> · Sao chính/phụ: {fp.keyStars.join(', ')}</span>
                    )}
                    {fp.tuanTriet.length > 0 && (
                      <span style={{ color: 'var(--vermilion-ink)', fontWeight: 600 }}>
                        {' '}· {fp.tuanTriet.join(' / ')}
                      </span>
                    )}
                    {fp.sihuaTags.length > 0 && (
                      <span style={{ color: 'var(--astral-gold-ink)', fontWeight: 600 }}>
                        {' '}· {fp.sihuaTags.join(', ')}
                      </span>
                    )}
                  </div>
                  {onSelectBranch && fp.branchIndex >= 0 && (
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm"
                      style={{ minHeight: '44px', fontSize: '0.8rem' }}
                      onClick={() => onSelectBranch(fp.branchIndex)}
                    >
                      Soi cung này
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {matchedPatterns.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)' }}>
                Cách cục kinh điển ứng hợp
              </div>
              {matchedPatterns.map((pat) => (
                <div key={`${pat.nameVi}-${pat.classicalSource}`} className="vm-citation-item">
                  <strong style={{ color: 'var(--ink-deep)' }}>{pat.nameVi}</strong>
                  {pat.hanziOriginal ? <span lang="zh-Hant"> ({pat.hanziOriginal})</span> : null}
                  <span> · {pat.statusVi}</span>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: '0.15rem' }}>
                    Nguồn: {pat.classicalSource}
                  </div>
                </div>
              ))}
            </div>
          )}

          {citations.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)' }}>
                Trích dẫn nguồn cổ thư
              </div>
              {citations.map((c, idx) => (
                <div key={`${c.sourceVi}-${idx}`} className="vm-citation-item">
                  <div style={{ fontWeight: 700, color: 'var(--astral-gold-ink)', fontSize: '0.84rem', marginBottom: '0.2rem' }}>
                    {c.sourceVi}
                    {typeof c.rarityPct === 'number' ? ` · Tỷ lệ hiếm ~${c.rarityPct.toFixed(1)}%` : ''}
                  </div>
                  {c.hanziOriginal && (
                    <div lang="zh-Hant" style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
                      「{c.hanziOriginal}」
                    </div>
                  )}
                  <div style={{ color: 'var(--ink-deep)' }}>{c.quoteVi}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
