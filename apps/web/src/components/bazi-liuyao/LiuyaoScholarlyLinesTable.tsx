import { ArrowRight, Circle, X } from 'lucide-react';
import type { WebLiuyaoViewModel } from '../../types/viewModels';

export interface LiuyaoScholarlyLinesTableProps {
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
}

export function LiuyaoScholarlyLinesTable({
  liuyao,
  castMode,
}: LiuyaoScholarlyLinesTableProps) {
  return (
    <div style={{ borderTop: '1px solid var(--border-fine)', paddingTop: '0.85rem' }}>
      <div
        className="mono"
        style={{
          display: 'flex',
          gap: '0.65rem 1.05rem',
          flexWrap: 'wrap',
          fontSize: '0.75rem',
          color: 'var(--ink-secondary)',
          marginBottom: '0.8rem',
        }}
      >
        <span>
          Phương thức: {castMode === 'coin-cast' ? 'Gieo 3 Đồng Xu (6 Hào)' : 'Mai Hoa Tiên Thiên Thời Khắc'}
        </span>
        <span>Thời khắc: {liuyao.inquiryTimeLabelVi}</span>
        <span>Họ quẻ: {liuyao.primaryHouseVi}</span>
        <span>Nhật thần: {liuyao.nhatThanBranchVi}</span>
        <span>Nguyệt phá: {liuyao.nguyetPhaBranchVi}</span>
        <span>Tuần không: {liuyao.tuanKhongVi}</span>
      </div>

      {/* Mobile (< 640px) zero-clipping 6-line card layout */}
      <div className="flex flex-col gap-2 sm:hidden" role="region" aria-label="Bảng 6 Hào Chu Dịch trên di động">
        {[...liuyao.linesBottomToTop].reverse().map((ln) => (
          <div
            key={`mob-${ln.lineNumber}`}
            className="min-w-0 rounded-lg border border-[var(--border-fine)] p-2.5 text-xs"
            style={{ background: ln.isMoving ? 'var(--vermilion-soft)' : 'var(--bg-canvas)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-2 font-code font-semibold text-[var(--ink-deep)]">
                <span>Hào {ln.lineNumber}</span>
                <span>{ln.isYang ? '━━━━━' : '━━ ━━'}</span>
                {ln.isMoving &&
                  (ln.isYang ? (
                    <Circle size={12} strokeWidth={2} aria-label="Hào dương động" />
                  ) : (
                    <X size={13} strokeWidth={2} aria-label="Hào âm động" />
                  ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--ink-muted)]">{ln.sixBeastVi}</span>
                {ln.isThe && <span className="vm-badge vm-badge-vermilion">Thế</span>}
                {!ln.isThe && ln.isUng && <span className="vm-badge">Ứng</span>}
              </div>
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
              <span className={`font-semibold elem-${ln.elementVi}`}>
                {ln.relativeVi} · {ln.stemVi} {ln.branchVi} ({ln.elementVi})
              </span>
              {ln.phucThanVi && (
                <span className="font-code text-[11px] text-[var(--ink-muted)]">
                  Phục: {ln.phucThanVi}
                </span>
              )}
            </div>
            <div className="mt-1 text-[var(--ink-secondary)]">
              {ln.isMoving && ln.transformedRelativeVi ? (
                <span className="inline-flex flex-wrap items-center gap-1">
                  <ArrowRight size={12} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {ln.transformedRelativeVi} ({ln.transformedBranchVi})
                  </span>
                  {ln.transformationTags && ln.transformationTags.length > 0 && (
                    <span className="font-code text-[11px] text-[var(--vermilion-ink)]">
                      · {ln.transformationTags.join(', ')}
                    </span>
                  )}
                </span>
              ) : (
                <span>
                  Tĩnh{ln.seasonStrength ? ` (${ln.seasonStrength})` : ''}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div role="region" aria-label="Bảng 6 Hào Chu Dịch" tabIndex={0} className="hidden sm:block" style={{ overflowX: 'auto' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '0.875rem',
          }}
        >
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-strong)', textAlign: 'left' }}>
              <th style={{ padding: '0.45rem' }}>Hào</th>
              <th style={{ padding: '0.45rem' }}>Lục Thú</th>
              <th style={{ padding: '0.45rem' }}>Phục Thần</th>
              <th style={{ padding: '0.45rem' }}>Tượng Hào</th>
              <th style={{ padding: '0.45rem' }}>Lục Thân · Nạp Giáp</th>
              <th style={{ padding: '0.45rem' }}>Thế / Ứng</th>
              <th style={{ padding: '0.45rem' }}>Hào Biến</th>
            </tr>
          </thead>
          <tbody>
            {[...liuyao.linesBottomToTop].reverse().map((ln) => (
              <tr
                key={ln.lineNumber}
                style={{
                  borderBottom: '1px solid var(--border-fine)',
                  background: ln.isMoving ? 'var(--vermilion-soft)' : 'transparent',
                }}
              >
                <td className="mono" style={{ padding: '0.48rem 0.45rem', fontWeight: 600 }}>
                  Hào {ln.lineNumber}
                </td>
                <td style={{ padding: '0.48rem 0.45rem', color: 'var(--ink-muted)' }}>{ln.sixBeastVi}</td>
                <td className="mono" style={{ padding: '0.48rem 0.45rem', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  {ln.phucThanVi ?? '—'}
                </td>
                <td className="mono" style={{ padding: '0.48rem 0.45rem', fontWeight: 700 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span>{ln.isYang ? '━━━━━' : '━━ ━━'}</span>
                    {ln.isMoving &&
                      (ln.isYang ? (
                        <Circle size={12} strokeWidth={2} aria-label="Hào dương động" />
                      ) : (
                        <X size={13} strokeWidth={2} aria-label="Hào âm động" />
                      ))}
                  </span>
                </td>
                <td style={{ padding: '0.48rem 0.45rem', fontWeight: 600 }}>
                  <span className={`elem-${ln.elementVi}`}>
                    {ln.relativeVi} · {ln.stemVi} {ln.branchVi} ({ln.elementVi})
                  </span>
                </td>
                <td className="mono" style={{ padding: '0.48rem 0.45rem' }}>
                  {ln.isThe ? (
                    <span className="vm-badge vm-badge-vermilion">Thế</span>
                  ) : ln.isUng ? (
                    <span className="vm-badge">Ứng</span>
                  ) : (
                    ''
                  )}
                </td>
                <td style={{ padding: '0.48rem 0.45rem', fontSize: '0.8125rem' }}>
                  {ln.isMoving && ln.transformedRelativeVi ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                      <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                      <span>
                        {ln.transformedRelativeVi} ({ln.transformedBranchVi})
                      </span>
                      {ln.transformationTags && ln.transformationTags.length > 0 && (
                        <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--vermilion-ink)' }}>
                          · {ln.transformationTags.join(', ')}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span>
                      Tĩnh
                      {ln.seasonStrength ? ` (${ln.seasonStrength})` : ''}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
