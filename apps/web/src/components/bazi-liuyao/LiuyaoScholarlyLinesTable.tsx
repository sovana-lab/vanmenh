import { ArrowRight, Circle, X } from 'lucide-react';
import type { WebLiuyaoLineViewModel, WebLiuyaoViewModel } from '../../types/viewModels';

export interface LiuyaoScholarlyLinesTableProps {
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
}

interface LineStatusBadge {
  key: string;
  label: string;
  className: string;
}

/** Maps classical per-line Lục Hào diagnostics and seasonal strength to status badges. */
function buildLineStatusBadges(ln: WebLiuyaoLineViewModel): LineStatusBadge[] {
  const badges: LineStatusBadge[] = [];

  const tk = (ln.tuanKhongKind ?? '').trim();
  if (tk && tk !== 'NONE') {
    if (tk === 'CHAN_KHONG' || /chân không/i.test(tk)) {
      badges.push({ key: 'tuan-khong', label: 'Chân Không', className: 'vm-badge vm-badge-vermilion' });
    } else if (tk === 'GIA_KHONG' || /giả không/i.test(tk)) {
      badges.push({ key: 'tuan-khong', label: 'Giả Không', className: 'vm-badge vm-badge-gold' });
    }
  }

  const np = (ln.nguyetPhaStatus ?? '').trim();
  if (np && np !== 'NONE') {
    if (np === 'NGUYET_PHA_BROKEN' || /^nguyệt phá$/i.test(np)) {
      badges.push({ key: 'nguyet-pha', label: 'Nguyệt Phá', className: 'vm-badge vm-badge-vermilion' });
    } else if (np === 'NGUYET_PHA_RESCUED' || /nguyệt phá.*hữu cứu/i.test(np)) {
      badges.push({
        key: 'nguyet-pha',
        label: 'Nguyệt Phá (Hữu Cứu)',
        className: 'vm-badge vm-badge-gold',
      });
    }
  }

  if (ln.isAmDong === true) {
    badges.push({ key: 'am-dong', label: 'Ám Động', className: 'vm-badge vm-badge-consensus' });
  }
  if (ln.isNhatPha === true) {
    badges.push({ key: 'nhat-pha', label: 'Nhật Phá', className: 'vm-badge vm-badge-vermilion' });
  }
  if (ln.isDongTan === true) {
    badges.push({ key: 'dong-tan', label: 'Động Tán', className: 'vm-badge vm-badge-vermilion' });
  }

  const monthStage = ln.monthStage4Vi?.trim();
  if (monthStage) {
    badges.push({ key: 'month-stage', label: `Nguyệt: ${monthStage}`, className: 'vm-badge' });
  }

  const dayStage = ln.dayStage4Vi?.trim();
  if (dayStage) {
    badges.push({ key: 'day-stage', label: `Nhật: ${dayStage}`, className: 'vm-badge' });
  }

  const season = ln.seasonStrength?.trim();
  if (season) {
    const isStrong = /vượng|tướng/i.test(season);
    badges.push({
      key: 'season-strength',
      label: season,
      className: isStrong ? 'vm-badge vm-badge-consensus' : 'vm-badge',
    });
  }

  return badges;
}

export function LiuyaoScholarlyLinesTable({
  liuyao,
  castMode,
}: LiuyaoScholarlyLinesTableProps) {
  const dungThanLineSet = new Set<number>([
    ...(typeof liuyao.dungThan?.primaryLine === 'number' ? [liuyao.dungThan.primaryLine] : []),
    ...(Array.isArray(liuyao.dungThan?.lineNumbers) ? liuyao.dungThan.lineNumbers : []),
  ]);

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
          marginBottom: '0.5rem',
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
      <p
        className="m-0 mb-2.5 text-[11.5px] text-[var(--ink-muted)]"
        aria-label="Chú giải ký hiệu bảng 6 hào"
      >
        Ký hiệu: <strong>━━━━━</strong> Dương · <strong>━━ ━━</strong> Âm · <strong>○ / ×</strong> Hào động biến sang quẻ biến · <strong>Thế</strong> (bản thân) / <strong>Ứng</strong> (đối phương).
      </p>

      {/* Mobile (< 640px) zero-clipping 6-line card layout */}
      <div className="flex flex-col gap-2 sm:hidden" role="region" aria-label="Bảng 6 Hào Chu Dịch trên di động">
        {[...liuyao.linesBottomToTop].reverse().map((ln) => {
          const badges = buildLineStatusBadges(ln);
          const isDungThanLine = dungThanLineSet.has(ln.lineNumber);
          return (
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[var(--ink-muted)]">{ln.sixBeastVi}</span>
                  {isDungThanLine && <span className="vm-badge vm-badge-gold">Dụng Thần</span>}
                  {ln.isThe && <span className="vm-badge vm-badge-vermilion">Thế</span>}
                  {!ln.isThe && ln.isUng && <span className="vm-badge">Ứng</span>}
                </div>
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
                <span className={`font-semibold elem-${ln.elementVi}`}>
                  {ln.relativeVi} · {ln.stemVi} {ln.branchVi} ({ln.elementVi})
                </span>
                {ln.phucThanVi && (
                  <span className="inline-flex flex-wrap items-center gap-1 font-code text-[11px] text-[var(--ink-muted)]">
                    <span>Phục: {ln.phucThanVi}</span>
                    {ln.phucThanDetails && (
                      <span
                        className={`vm-badge ${
                          ln.phucThanDetails.status === 'HUU_DUNG'
                            ? 'vm-badge-consensus'
                            : 'vm-badge-vermilion'
                        }`}
                      >
                        {ln.phucThanDetails.status === 'HUU_DUNG' ? 'Hữu Dụng' : 'Vô Dụng'}
                      </span>
                    )}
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
                  <span>Tĩnh</span>
                )}
              </div>
              <div
                data-testid={`liuyao-line-badges-mob-${ln.lineNumber}`}
                className={badges.length > 0 ? 'mt-1.5 flex flex-wrap gap-1' : 'flex flex-wrap gap-1'}
              >
                {badges.map((badge) => (
                  <span key={badge.key} className={badge.className}>
                    {badge.label}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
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
              <th scope="col" style={{ padding: '0.45rem' }}>Hào</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Lục Thú</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Phục Thần</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Tượng Hào</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Lục Thân · Nạp Giáp</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Thế / Ứng</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Hào Biến</th>
              <th scope="col" style={{ padding: '0.45rem' }}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {[...liuyao.linesBottomToTop].reverse().map((ln) => {
              const badges = buildLineStatusBadges(ln);
              const isDungThanLine = dungThanLineSet.has(ln.lineNumber);
              return (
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
                    {ln.phucThanVi ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span>{ln.phucThanVi}</span>
                        {ln.phucThanDetails && (
                          <span
                            className={`vm-badge ${
                              ln.phucThanDetails.status === 'HUU_DUNG'
                                ? 'vm-badge-consensus'
                                : 'vm-badge-vermilion'
                            }`}
                          >
                            {ln.phucThanDetails.status === 'HUU_DUNG' ? 'Hữu Dụng' : 'Vô Dụng'}
                          </span>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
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
                    {isDungThanLine && (
                      <span className="vm-badge vm-badge-gold ml-1.5">Dụng Thần</span>
                    )}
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
                      <span>Tĩnh</span>
                    )}
                  </td>
                  <td style={{ padding: '0.48rem 0.45rem' }}>
                    <div
                      data-testid={`liuyao-line-badges-desk-${ln.lineNumber}`}
                      className="flex flex-wrap gap-1"
                    >
                      {badges.map((badge) => (
                        <span key={badge.key} className={badge.className}>
                          {badge.label}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
