import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, PanelRightOpen } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { WebZiweiSheetViewModel } from '../types/viewModels';

export interface MobilePalaceDeckProps {
  sheet: WebZiweiSheetViewModel;
  selectedBranch: number | null;
  onSelectBranch: (branchIndex: number) => void;
  onOpenDrawer?: (branchIndex: number) => void;
}

export function MobilePalaceDeck({
  sheet,
  selectedBranch,
  onSelectBranch,
  onOpenDrawer,
}: MobilePalaceDeckProps) {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shouldReduceMotion = useReducedMotion();
  const activeBranch = selectedBranch ?? sheet.menhBranch;
  const activePalace = sheet.palacesByBranch[activeBranch] ?? sheet.palacesByBranch[0]!;

  useEffect(() => {
    const el = cardRefs.current[activeBranch];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeBranch, shouldReduceMotion]);

  const handlePrev = () => {
    onSelectBranch((activeBranch + 11) % 12);
  };

  const handleNext = () => {
    onSelectBranch((activeBranch + 1) % 12);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {/* Explicit WCAG 2.2 AA Non-Drag Navigation Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
            THẺ 12 CUNG · {activePalace.palaceName.toUpperCase()} ({activePalace.branchVi})
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            aria-label="Cung trước"
            style={{ minWidth: '44px', minHeight: '44px', padding: '0.45rem 0.75rem' }}
            onClick={handlePrev}
          >
            <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Cung trước</span>
          </button>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            aria-label="Cung tiếp"
            style={{ minWidth: '44px', minHeight: '44px', padding: '0.45rem 0.75rem' }}
            onClick={handleNext}
          >
            <span>Cung tiếp</span>
            <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Quick 12-Palace Jump Pills (minHeight 44px) */}
      <div
        role="group"
        aria-label="Chọn nhanh 12 cung"
        style={{
          display: 'flex',
          gap: '0.4rem',
          overflowX: 'auto',
          paddingBottom: '0.25rem',
          maxWidth: '100%',
        }}
      >
        {sheet.palacesByBranch.map((palace) => {
          const isCurrent = palace.branchIndex === activeBranch;
          return (
            <button
              key={`deck-pill-${palace.branchIndex}`}
              type="button"
              aria-pressed={isCurrent}
              className={`vm-btn vm-btn-sm ${isCurrent ? 'vm-btn-primary' : ''}`}
              style={{
                minHeight: '44px',
                minWidth: '44px',
                flexShrink: 0,
                padding: '0.4rem 0.7rem',
                fontSize: '0.75rem',
              }}
              onClick={() => onSelectBranch(palace.branchIndex)}
            >
              <span>
                {palace.palaceName} ({palace.branchVi})
              </span>
            </button>
          );
        })}
      </div>

      {/* Horizontal Scroll-Snap Thumb Deck */}
      <div
        className="mobile-palace-deck"
        style={{
          scrollSnapType: 'x mandatory',
          paddingInline: '16px',
          maxWidth: '100%',
        }}
      >
        {sheet.palacesByBranch.map((palace) => {
          const isCurrent = palace.branchIndex === activeBranch;
          const isLuuNien = sheet.luuNienSummary?.luuNienPalaceBranch === palace.branchIndex;
          const nguyetMonth = sheet.nguyetHan.find((nh) => nh.branchIndex === palace.branchIndex)?.lunarMonth;
          return (
            <div
              key={`deck-card-${palace.branchIndex}`}
              ref={(el) => {
                cardRefs.current[palace.branchIndex] = el;
              }}
              className="mobile-palace-card"
              style={{
                flex: '0 0 min(320px, calc(100% - 24px))',
                scrollSnapAlign: 'center',
                borderColor: isCurrent ? 'var(--vermilion-anchor)' : 'var(--border-strong)',
                background: isCurrent ? 'var(--vermilion-soft)' : 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.65rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.4rem',
                    paddingBottom: '0.45rem',
                    borderBottom: '1px dashed var(--border-fine)',
                  }}
                >
                  <strong style={{ fontSize: '0.9375rem', color: palace.isMenh ? 'var(--vermilion-ink)' : 'var(--ink-deep)' }}>
                    {palace.palaceName}
                    {palace.isThan ? ' · THÂN' : ''}
                  </strong>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    {palace.stemVi} {palace.branchVi} · ĐH {palace.daiHanStartAge}–{palace.daiHanEndAge}
                    {nguyetMonth !== undefined ? ` · Th.${nguyetMonth}` : ''}
                  </span>
                </div>

                <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {palace.majorStars.length > 0 ? (
                    palace.majorStars.map((st) => (
                      <div key={st.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 700 }}>
                        <span className={`elem-${st.elementVi}`}>
                          {st.name}
                          {st.brightness ? ` (${st.brightness})` : ''}
                        </span>
                        {st.sihuaTransform && (
                          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--vermilion-ink)' }}>
                            {st.sihuaTransform}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                      <em>Vô Chính Diệu</em>
                      {palace.borrowedMajorStars.length > 0 && (
                        <span>
                          {' '}
                          · Mượn:{' '}
                          {palace.borrowedMajorStars
                            .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
                            .join(', ')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {(palace.tuanTrung || palace.trietLo || isLuuNien) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.5rem' }}>
                    {palace.tuanTrung && <span className="tuan-triet-pill">TUẦN</span>}
                    {palace.trietLo && <span className="tuan-triet-pill triet">TRIỆT</span>}
                    {isLuuNien && (
                      <span className="vm-badge vm-badge-vermilion">
                        LN {sheet.luuNienSummary?.targetYear}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '44px', minWidth: '44px', width: '100%' }}
                onClick={() =>
                  onOpenDrawer
                    ? onOpenDrawer(palace.branchIndex)
                    : onSelectBranch(palace.branchIndex)
                }
              >
                <PanelRightOpen size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Xem chi tiết Cung {palace.palaceName}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
