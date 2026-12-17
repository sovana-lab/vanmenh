import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { m } from 'motion/react';
import { sacredAudio } from '../../lib/sacredAudio';
import type { WebBaziViewModel } from '../../types/viewModels';
import { PILLAR_POS_LABEL } from './baziLiuyaoLabels';

export interface BaziStrengthSectionProps {
  bazi: WebBaziViewModel;
  effectiveScoreBps: number;
  scorePct: string;
  strengthRatio: number;
  isBorderlineStrength: boolean;
  shouldReduceMotion: boolean;
}

export function BaziStrengthSection({
  bazi,
  effectiveScoreBps,
  scorePct,
  strengthRatio,
  isBorderlineStrength,
  shouldReduceMotion,
}: BaziStrengthSectionProps) {
  const [strengthBreakdownOpen, setStrengthBreakdownOpen] = useState(false);

  const strengthBreakdown = bazi.strengthBreakdown as
    | (NonNullable<WebBaziViewModel['strengthBreakdown']> & {
        supportScoreBps?: number;
        tietHaoKhacScoreBps?: number;
        interactionAdjustmentBps?: number;
      })
    | undefined;

  return (
    <div style={{ marginBottom: '1.1rem' }}>
      <div
        className="text-[13px]"
        data-testid="bazi-strength-scale-endpoints"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
          fontSize: '0.8125rem',
          marginBottom: '0.35rem',
        }}
      >
        <span className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
          Thân Nhược (&le;44%)
        </span>
        <span
          className="mono text-[13px]"
          style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink-deep)' }}
        >
          Độ mạnh của bản mệnh: {scorePct}%
        </span>
        <span className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
          Thân Vượng (&ge;52%)
        </span>
      </div>
      <div
        style={{
          height: '8px',
          background: 'var(--bg-recessed)',
          borderRadius: 'var(--radius-xs)',
          overflow: 'hidden',
          position: 'relative',
          border: '1px solid var(--border-fine)',
        }}
      >
        <m.div
          initial={shouldReduceMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: strengthRatio }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.35,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            width: '100%',
            height: '100%',
            transformOrigin: 'left center',
            background:
              bazi.strengthClass === 'THAN_VUONG'
                ? 'var(--vermilion-anchor)'
                : bazi.strengthClass === 'THAN_NHUOC'
                  ? 'var(--astral-gold)'
                  : 'var(--elem-moc)',
          }}
        />
      </div>

      {strengthBreakdown && (() => {
        const supportBps = strengthBreakdown.supportScoreBps ?? bazi.dayMasterScoreBps;
        const oppBps =
          strengthBreakdown.tietHaoKhacScoreBps ?? Math.max(0, 10000 - supportBps);
        const adjBps =
          strengthBreakdown.interactionAdjustmentBps ??
          effectiveScoreBps - bazi.dayMasterScoreBps;
        const adjSign = adjBps > 0 ? '+' : adjBps < 0 ? '−' : '';
        const adjPctLabel = `${adjSign}${(Math.abs(adjBps) / 100).toFixed(1)}%`;
        const rootedLabels = strengthBreakdown.rootedPositions.map(
          (pos) => PILLAR_POS_LABEL[pos as keyof typeof PILLAR_POS_LABEL] ?? pos,
        );

        return (
          <div
            style={{
              marginTop: '0.65rem',
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-fine)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              aria-expanded={strengthBreakdownOpen}
              aria-controls="bazi-strength-breakdown-body"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                setStrengthBreakdownOpen((prev) => !prev);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.6rem',
                padding: '0.62rem 0.85rem',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                color: 'var(--ink-deep)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                <strong style={{ fontSize: '0.875rem' }}>
                  Giải trình Vượng Suy (Đắc Lệnh · Đắc Địa · Đắc Thế · Hợp Hóa)
                </strong>
                <span
                  className={`vm-badge text-[13px] ${
                    strengthBreakdown.dacLenh ? 'vm-badge-consensus' : ''
                  }`}
                  style={{ fontSize: '0.8125rem' }}
                >
                  {strengthBreakdown.dacLenh ? 'Đắc Lệnh' : 'Thất Lệnh'}
                </span>
                <span
                  className={`vm-badge text-[13px] ${
                    strengthBreakdown.dacDia ? 'vm-badge-consensus' : ''
                  }`}
                  style={{ fontSize: '0.8125rem' }}
                >
                  {strengthBreakdown.dacDia ? 'Đắc Địa' : 'Thất Địa'}
                </span>
                <span
                  className={`vm-badge text-[13px] ${
                    strengthBreakdown.dacTro ? 'vm-badge-consensus' : ''
                  }`}
                  style={{ fontSize: '0.8125rem' }}
                >
                  {strengthBreakdown.dacTro ? 'Đắc Thế' : 'Thất Thế'}
                </span>
                {adjBps !== 0 && (
                  <span
                    className={`vm-badge text-[13px] ${
                      adjBps > 0 ? 'vm-badge-gold' : 'vm-badge-vermilion'
                    }`}
                    style={{ fontSize: '0.8125rem' }}
                  >
                    Hợp Hóa: {adjPctLabel}
                  </span>
                )}
              </div>
              {strengthBreakdownOpen ? (
                <ChevronUp size={16} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <ChevronDown size={16} strokeWidth={1.6} aria-hidden="true" />
              )}
            </button>

            {isBorderlineStrength && (
              <div
                role="note"
                style={{
                  margin: '0 0.85rem 0.65rem',
                  padding: '0.5rem 0.7rem',
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--astral-gold-soft)',
                  border: '1px solid var(--astral-gold-border)',
                  fontSize: '0.8125rem',
                  color: 'var(--ink-deep)',
                }}
              >
                <strong>Lưu ý vùng giáp ranh (46%–54%):</strong> Điểm hiệu dụng đạt{' '}
                <span className="mono">{scorePct}%</span> nằm sát ngưỡng phân định Thân Nhược / Thân Vượng — nên đối chiếu thêm Đại Vận, Lưu Niên và Điều Hậu trước khi chốt Dụng Thần.
              </div>
            )}

            {strengthBreakdownOpen && (
              <div
                id="bazi-strength-breakdown-body"
                style={{
                  padding: '0.75rem 0.85rem 0.85rem',
                  borderTop: '1px dashed var(--border-fine)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(175px, 100%), 1fr))',
                    gap: '0.55rem',
                  }}
                >
                  <div
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-fine)',
                    }}
                  >
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                      1. Đắc Lệnh (Nguyệt Lệnh)
                    </div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                      {strengthBreakdown.dacLenh ? 'Đắc Lệnh' : 'Thất Lệnh'} · {strengthBreakdown.monthPhaseVi || '—'}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-fine)',
                    }}
                  >
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                      2. Đắc Địa (Thông Căn)
                    </div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                      {strengthBreakdown.dacDia
                        ? `Có gốc (${rootedLabels.join(', ')})`
                        : 'Không có gốc mạnh'}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-fine)',
                    }}
                  >
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                      3. Đắc Thế (Sinh Trợ / Khắc Tiết)
                    </div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                      {strengthBreakdown.dacTro ? 'Đắc Thế' : 'Thất Thế'}
                    </div>
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', marginTop: '0.12rem' }}>
                      Sinh trợ {(supportBps / 100).toFixed(1)}% · Khắc/Tiết {(oppBps / 100).toFixed(1)}%
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-fine)',
                    }}
                  >
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                      4. Hợp Hóa &amp; Hiệu Dụng
                    </div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                      Điều chỉnh: {adjPctLabel}
                    </div>
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', marginTop: '0.12rem' }}>
                      Gốc {(bazi.dayMasterScoreBps / 100).toFixed(1)}% {adjBps >= 0 ? '+' : '−'}{' '}
                      {(Math.abs(adjBps) / 100).toFixed(1)}% = <strong>{scorePct}%</strong>
                    </div>
                  </div>
                </div>

                {strengthBreakdown.specialPattern &&
                  strengthBreakdown.specialPattern !== 'NONE' && (
                    <div className="mono text-[13px]" style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)' }}>
                      Đặc cách nhận diện:{' '}
                      <strong>{strengthBreakdown.specialPatternLabelVi}</strong>
                    </div>
                  )}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
