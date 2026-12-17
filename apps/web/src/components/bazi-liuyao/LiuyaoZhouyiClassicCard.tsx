import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import type { WebLiuyaoViewModel } from '../../types/viewModels';
import { TermHelpPopover } from '../ui/term-help-popover';
import { normalizeLiuyaoPunctuation } from './baziLiuyaoLabels';

export interface LiuyaoZhouyiClassicCardProps {
  liuyao: WebLiuyaoViewModel;
}

export function LiuyaoZhouyiClassicCard({ liuyao }: LiuyaoZhouyiClassicCardProps) {
  const [zhouyiAllLinesOpen, setZhouyiAllLinesOpen] = useState(false);
  const [showZhouyiHanzi, setShowZhouyiHanzi] = useState(false);

  const classic = liuyao.zhouyiClassic;
  if (!classic) return null;

  return (
    <section
      aria-label="Kinh Dịch Cổ Thư — Quái Từ, Đại Tượng và Hào Từ"
      className="rounded-xl border border-[var(--border-fine)] p-3.5 sm:p-4"
      style={{ background: 'var(--bg-canvas)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-fine)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vermilion)]">
            Chu Dịch · Quẻ #{classic.primary.kingWenNumber}
          </span>
          <span className="text-sm font-semibold text-[var(--ink-deep)]">
            {classic.primary.nameVi} ({classic.primary.nameZh})
          </span>
          <span
            className={`vm-badge ${
              classic.primary.polarity === 'CAT'
                ? 'vm-badge-consensus'
                : classic.primary.polarity === 'HUNG'
                  ? 'vm-badge-vermilion'
                  : 'vm-badge-gold'
            }`}
          >
            {classic.primary.polarity === 'CAT'
              ? 'Cát'
              : classic.primary.polarity === 'HUNG'
                ? 'Thận trọng'
                : 'Trung bình'}
          </span>
        </div>
        <button
          type="button"
          className="vm-btn vm-btn-sm"
          aria-pressed={showZhouyiHanzi}
          onClick={() => {
            setShowZhouyiHanzi((v) => {
              const next = !v;
              if (next) void ensureClassicalCjkFont();
              return next;
            });
          }}
        >
          {showZhouyiHanzi ? 'Ẩn nguyên văn Hán tự' : 'Hiện nguyên văn Hán tự'}
        </button>
      </div>

      <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-deep)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Quái Từ (Lời Quẻ)
          </p>
          <p className="mt-0.5 text-[var(--ink-deep)]">
            {normalizeLiuyaoPunctuation(classic.primary.quaiTuVi)}
          </p>
          {showZhouyiHanzi && (
            <p className="mt-0.5 font-code text-xs text-[var(--ink-secondary)]">
              {classic.primary.quaiTuZh}
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Đại Tượng Truyện (Tâm Pháp Xử Thế)
          </p>
          <p className="mt-0.5 text-[var(--ink-deep)]">
            {normalizeLiuyaoPunctuation(classic.primary.daiTuongVi)}
          </p>
          {showZhouyiHanzi && (
            <p className="mt-0.5 font-code text-xs text-[var(--ink-secondary)]">
              {classic.primary.daiTuongZh}
            </p>
          )}
        </div>

        {classic.primary.phanBoiChauExcerptVi && (
          <div
            className="rounded-lg border border-[var(--border-fine)] p-2.5"
            style={{ background: 'var(--bg-recessed)' }}
            data-testid="zhouyi-phan-boi-chau-card"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--vermilion)]">
              Chu Dịch Quốc Văn Diễn Giải · Phan Bội Châu
            </p>
            <p className="mt-0.5 text-[var(--ink-deep)]">
              {normalizeLiuyaoPunctuation(classic.primary.phanBoiChauExcerptVi)}
            </p>
            {classic.primary.phanBoiChauRef && (
              <p className="mt-1 font-code text-[11px] text-[var(--ink-muted)]">
                {classic.primary.phanBoiChauRef}
              </p>
            )}
          </div>
        )}

        {classic.primary.everydaySymbolsVi.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Ứng Tượng Đời Thường
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {classic.primary.everydaySymbolsVi.map((sym, idx) => (
                <span key={`sym-${idx}`} className="vm-badge">
                  {sym}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Moving Lines Focus */}
        {classic.movingLineTexts.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-fine)]">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--vermilion)]">
                Hào Động Trọng Tâm ({classic.movingLineTexts.length} hào)
              </p>
              <TermHelpPopover term="Hào Động Trọng Tâm">
                Quẻ Dịch gồm 6 hào từ dưới lên. Hào Động là hào đang biến chuyển — điểm nhấn quan trọng nhất cho biết sự việc sắp đổi hướng thế nào.
              </TermHelpPopover>
            </div>
            <div className="mt-2 space-y-2">
              {classic.movingLineTexts.map((ln) => (
                <div
                  key={`mv-${ln.lineNumber}`}
                  className="rounded-lg border border-[var(--border-fine)] p-2.5"
                  style={{ background: 'var(--vermilion-soft)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-[var(--ink-deep)]">
                      Hào {ln.lineNumber} · {ln.lineTitleVi}
                    </span>
                    <span className="vm-badge">
                      {ln.polarity === 'CAT' ? 'Cát' : ln.polarity === 'HUNG' ? 'Cảnh báo' : 'Trung'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--ink-deep)]">{ln.haoTuVi}</p>
                  {showZhouyiHanzi && (
                    <p className="mt-0.5 font-code text-[11px] text-[var(--ink-secondary)]">
                      {ln.haoTuZh}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">{ln.modernAdviceVi}</p>
                </div>
              ))}
              {classic.extraLine && (
                <div
                  className="rounded-lg border border-[var(--border-fine)] p-2.5"
                  style={{ background: 'var(--bg-paper)' }}
                >
                  <span className="text-xs font-bold text-[var(--vermilion)]">
                    {classic.extraLine.lineTitleVi} (6 hào toàn động)
                  </span>
                  <p className="mt-1 text-xs font-medium text-[var(--ink-deep)]">
                    {classic.extraLine.haoTuVi}
                  </p>
                  {showZhouyiHanzi && (
                    <p className="mt-0.5 font-code text-[11px] text-[var(--ink-secondary)]">
                      {classic.extraLine.haoTuZh}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {classic.extraLine.modernAdviceVi}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Transformed Hexagram Direction */}
        {classic.transformed && (
          <div
            className="rounded-lg border border-[var(--border-fine)] p-2.5"
            style={{ background: 'var(--bg-paper)' }}
          >
            <p className="text-xs font-semibold text-[var(--ink-deep)]">
              Xu hướng Quẻ Biến · #{classic.transformed.kingWenNumber}{' '}
              {classic.transformed.nameVi} ({classic.transformed.nameZh}):{' '}
              <span className="font-normal text-[var(--ink-secondary)]">
                {normalizeLiuyaoPunctuation(classic.transformed.coreThemeVi)}
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {normalizeLiuyaoPunctuation(classic.transformed.modernInterpretationVi)}
            </p>
          </div>
        )}

        {/* Toggle all 6 lines of primary hexagram */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            aria-expanded={zhouyiAllLinesOpen}
            onClick={() => setZhouyiAllLinesOpen((open) => !open)}
          >
            <span>
              {zhouyiAllLinesOpen
                ? 'Ẩn trọn bộ 6 Hào Từ của quẻ'
                : 'Tra cứu trọn bộ 6 Hào Từ của quẻ'}
            </span>
            {zhouyiAllLinesOpen ? (
              <ChevronUp size={14} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
          <span className="text-[11px] text-[var(--ink-muted)]">
            Nguồn: {classic.classicalSource}
          </span>
        </div>

        {zhouyiAllLinesOpen && (
          <div className="mt-2 space-y-1.5 border-t border-[var(--border-fine)] pt-2.5">
            {[...classic.allLines].reverse().map((ln) => {
              const isMoving = liuyao.movingLines.includes(ln.lineNumber);
              return (
                <div
                  key={`zy-all-${ln.lineNumber}`}
                  className="rounded-lg border border-[var(--border-fine)] p-2 text-xs"
                  style={{ background: isMoving ? 'var(--vermilion-soft)' : 'var(--bg-paper)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold text-[var(--ink-deep)]">
                      Hào {ln.lineNumber} · {ln.lineTitleVi}
                      {isMoving ? ' (Động)' : ''}
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      {ln.polarity === 'CAT' ? 'Cát' : ln.polarity === 'HUNG' ? 'Thận trọng' : 'Trung'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--ink-deep)]">{ln.haoTuVi}</p>
                  {showZhouyiHanzi && (
                    <p className="mt-0.5 font-code text-[11px] text-[var(--ink-secondary)]">
                      {ln.haoTuZh}
                    </p>
                  )}
                  <p className="mt-0.5 text-[var(--ink-secondary)]">{ln.modernAdviceVi}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
