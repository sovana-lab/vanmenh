import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Coins,
  Compass,
  X,
} from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';
import type { WebBaziViewModel, WebLiuyaoViewModel } from '../types/viewModels';

export interface BaziLiuyaoPanelProps {
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  showScholarlyXRay?: boolean;
  defaultLiuyaoOpen?: boolean;
  hasBirthDate?: boolean;
  onOpenCalibration?: () => void;
}

export function BaziLiuyaoPanel({
  bazi,
  liuyao,
  castMode,
  onCastMaiHoa,
  onCastThreeCoins,
  showScholarlyXRay = false,
  defaultLiuyaoOpen = false,
  hasBirthDate = true,
  onOpenCalibration,
}: BaziLiuyaoPanelProps) {
  const shouldReduceMotion = useReducedMotion();
  const [liuyaoOpen, setLiuyaoOpen] = useState(defaultLiuyaoOpen);
  const [inquiryTopic, setInquiryTopic] = useState('');
  const scorePct = (bazi.dayMasterScoreBps / 100).toFixed(1);
  const strengthRatio = Math.min(1, Math.max(0.04, bazi.dayMasterScoreBps / 10000));

  useEffect(() => {
    if (defaultLiuyaoOpen) {
      setLiuyaoOpen(true);
    }
  }, [defaultLiuyaoOpen]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {!hasBirthDate && onOpenCalibration && (
        <div
          className="vm-callout vm-callout-gold"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <span>
            <strong>Đang xem quẻ hỏi việc theo thời khắc hiện tại.</strong> Khắc thêm ngày giờ sinh để tính chính xác
            Tứ Trụ Tử Bình cá nhân của bạn.
          </span>
          <button
            type="button"
            className="vm-btn vm-btn-sm vm-btn-primary"
            style={{ minHeight: '44px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenCalibration();
            }}
          >
            <span>Khắc ngày giờ sinh</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Block 1: Quantitative Bát Tự 4-Pillar + Cùng Thông Bảo Giám (Flat inside App.tsx card) */}
      <section aria-labelledby="bazi-card-heading">
        <div className="vm-card-header">
          <div>
            <h3 id="bazi-card-heading" className="vm-section-title">
              <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
                BÁT TỰ
              </span>
              Tứ Trụ Tử Bình · Nhật Chủ {bazi.dayMasterStemVi} ({bazi.dayMasterElement})
            </h3>
            <p className="vm-subtitle">
              Xem độ mạnh yếu bản mệnh và cách cân bằng Ngũ Hành theo ngày giờ sinh.
            </p>
          </div>
          <span
            className={`vm-badge ${
              bazi.strengthClass === 'THAN_VUONG'
                ? 'vm-badge-vermilion'
                : bazi.strengthClass === 'THAN_NHUOC'
                  ? 'vm-badge-gold'
                  : 'vm-badge-consensus'
            }`}
          >
            {bazi.strengthLabelVi} · {scorePct}%
            {showScholarlyXRay ? ` (${bazi.dayMasterScoreBps} bps)` : ''}
          </span>
        </div>

        {/* Strength Bar (GPU scaleX only) */}
        <div style={{ marginBottom: '1.15rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '0.5rem',
              flexWrap: 'wrap',
              fontSize: '0.75rem',
              marginBottom: '0.35rem',
            }}
          >
            <span className="mono" style={{ color: 'var(--ink-muted)' }}>
              Thân Nhược (&le;44%)
            </span>
            <span className="mono" style={{ fontWeight: 600, color: 'var(--ink-deep)' }}>
              Độ mạnh của bản mệnh: {scorePct}%
            </span>
            <span className="mono" style={{ color: 'var(--ink-muted)' }}>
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
        </div>

        {/* 4 Pillars Grid (flat hairline cells, >= 12px text) */}
        <div
          role="region"
          aria-label="Bảng Tứ Trụ Bát Tự"
          tabIndex={0}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(132px, 1fr))',
            gap: '0.75rem',
            overflowX: 'auto',
          }}
        >
          {bazi.pillars.map((p) => (
            <div
              key={p.roleVi}
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem',
                textAlign: 'center',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                TRỤ {p.roleVi.toUpperCase()}
              </div>
              <div className="vm-badge" style={{ marginTop: '0.3rem', fontSize: '0.75rem' }}>
                {p.tenGodStemVi}
              </div>
              <div style={{ margin: '0.5rem 0', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '0.04em' }}>
                <span className={`elem-${p.stemElement}`}>{p.stemVi}</span>{' '}
                <span className={`elem-${p.branchElement}`}>{p.branchVi}</span>
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                {p.napAmVi}
              </div>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                Không vong: {p.tuanKhongVi}
              </div>

              {/* Hidden Stems */}
              <div
                style={{
                  marginTop: '0.55rem',
                  paddingTop: '0.45rem',
                  borderTop: '1px dashed var(--border-fine)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                  fontSize: '0.75rem',
                }}
              >
                {p.hiddenStems.map((hs) => (
                  <div key={hs.stemVi} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.25rem' }}>
                    <span className={`elem-${hs.elementVi}`} style={{ fontWeight: 600 }}>
                      {hs.stemVi} ({hs.tenGodVi})
                    </span>
                    <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                      {hs.weightPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Cùng Thông Bảo Giám Điều Hậu */}
        <div
          className="vm-callout vm-callout-gold"
          style={{
            marginTop: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            fontSize: '0.9375rem',
          }}
        >
          <div>
            <strong>Điều Hậu Dụng Thần (Cùng Thông Bảo Giám):</strong>{' '}
            {bazi.dieuHauGodsVi.length > 0 && (
              <span className="vm-badge vm-badge-gold" style={{ marginRight: '0.45rem' }}>
                Ưu tiên: {bazi.dieuHauGodsVi.join(' · ')}
              </span>
            )}
            <span>{bazi.dieuHauSummaryVi}</span>
          </div>
          {bazi.climateAuditNoteVi && (
            <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              <strong>Gợi ý theo khí hậu nơi sinh:</strong> {bazi.climateAuditNoteVi}
            </div>
          )}
        </div>
      </section>

      {/* Block 2: Real-Time Divination (Gieo Quẻ Hỏi Việc Hiện Tại — isolated from birth hour) */}
      <section
        aria-labelledby="liuyao-drawer-heading"
        style={{ paddingTop: '1.25rem', borderTop: '1px solid var(--border-fine)' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h3 id="liuyao-drawer-heading" className="vm-section-title">
              <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
                CHU DỊCH
              </span>
              Quẻ {liuyao.primaryNameVi}
              {liuyao.transformedNameVi ? (
                <>
                  {' '}
                  <ArrowRight
                    size={16}
                    strokeWidth={1.5}
                    style={{ display: 'inline', verticalAlign: 'middle' }}
                    aria-hidden="true"
                  />{' '}
                  Biến {liuyao.transformedNameVi}
                </>
              ) : (
                ' (Quẻ Tĩnh)'
              )}
            </h3>
            <p
              className="mono"
              style={{
                margin: '0.35rem 0 0',
                fontSize: '0.75rem',
                color: 'var(--ink-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                flexWrap: 'wrap',
              }}
            >
              <Clock size={14} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
              <span>
                <strong>Gieo quẻ hỏi việc theo thời khắc hiện tại</strong> (không dùng giờ sinh) —{' '}
                {liuyao.inquiryTimeLabelVi}
              </span>
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              onClick={() => {
                sacredAudio.playBellHarmonic();
                onCastMaiHoa();
                setLiuyaoOpen(true);
              }}
            >
              <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Lập quẻ theo giờ hiện tại</span>
            </button>
            <button
              type="button"
              className="vm-btn vm-btn-sm vm-btn-primary"
              onClick={() => {
                sacredAudio.playCoinBounce(1);
                onCastThreeCoins();
                setLiuyaoOpen(true);
              }}
            >
              <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Gieo 3 Đồng Xu (Lục Hào)</span>
            </button>
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              aria-expanded={liuyaoOpen}
              onClick={() => {
                sacredAudio.playWoodblockTap();
                setLiuyaoOpen((o) => !o);
              }}
            >
              <span>{liuyaoOpen ? 'Thu gọn bàn quẻ' : 'Mở bàn quẻ Lục Hào'}</span>
              {liuyaoOpen ? (
                <ChevronUp size={15} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Question Context Input for Real-Time Divination */}
        <div style={{ marginTop: '0.85rem', maxWidth: '520px' }}>
          <label className="vm-label" htmlFor="liuyao-question-input">
            <span>Việc cần hỏi tại thời khắc hiện tại (tùy chọn)</span>
          </label>
          <input
            id="liuyao-question-input"
            type="text"
            className="vm-input"
            placeholder="Ví dụ: Có nên nhận dự án mới trong quý này không?"
            value={inquiryTopic}
            onChange={(e) => setInquiryTopic(e.target.value)}
            style={{ marginTop: '0.35rem' }}
          />
        </div>

        {liuyaoOpen && (
          <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-fine)', paddingTop: '0.9rem' }}>
            {inquiryTopic.trim() && (
              <div className="vm-callout" style={{ marginBottom: '0.75rem', fontSize: '0.9375rem' }}>
                <strong>Câu hỏi hiện tại:</strong> {inquiryTopic.trim()}
              </div>
            )}

            <div
              className="mono"
              style={{
                display: 'flex',
                gap: '0.75rem 1.15rem',
                flexWrap: 'wrap',
                fontSize: '0.75rem',
                color: 'var(--ink-secondary)',
                marginBottom: '0.85rem',
              }}
            >
              <span>
                Phương thức: {castMode === 'coin-cast' ? 'Gieo 3 Đồng Xu (6 Hào)' : 'Mai Hoa Tiên Thiên Thời Khắc'}
              </span>
              <span>Thời khắc hiện tại: {liuyao.inquiryTimeLabelVi}</span>
              <span>Họ quẻ: {liuyao.primaryHouseVi}</span>
              <span>Nhật thần: {liuyao.nhatThanBranchVi}</span>
              <span>Nguyệt phá: {liuyao.nguyetPhaBranchVi}</span>
              <span>Tuần không: {liuyao.tuanKhongVi}</span>
            </div>

            <div role="region" aria-label="Bảng 6 Hào Chu Dịch" tabIndex={0} style={{ overflowX: 'auto' }}>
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
                      <td className="mono" style={{ padding: '0.5rem 0.45rem', fontWeight: 600 }}>
                        Hào {ln.lineNumber}
                      </td>
                      <td style={{ padding: '0.5rem 0.45rem', color: 'var(--ink-muted)' }}>{ln.sixBeastVi}</td>
                      <td className="mono" style={{ padding: '0.5rem 0.45rem', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {ln.phucThanVi ?? '—'}
                      </td>
                      <td className="mono" style={{ padding: '0.5rem 0.45rem', fontWeight: 700 }}>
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
                      <td style={{ padding: '0.5rem 0.45rem', fontWeight: 600 }}>
                        <span className={`elem-${ln.elementVi}`}>
                          {ln.relativeVi} · {ln.stemVi} {ln.branchVi} ({ln.elementVi})
                        </span>
                      </td>
                      <td className="mono" style={{ padding: '0.5rem 0.45rem' }}>
                        {ln.isThe ? (
                          <span className="vm-badge vm-badge-vermilion">THẾ</span>
                        ) : ln.isUng ? (
                          <span className="vm-badge">ỨNG</span>
                        ) : (
                          ''
                        )}
                      </td>
                      <td style={{ padding: '0.5rem 0.45rem', fontSize: '0.8125rem' }}>
                        {ln.isMoving && ln.transformedRelativeVi ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                            <span>
                              {ln.transformedRelativeVi} ({ln.transformedBranchVi})
                            </span>
                          </span>
                        ) : (
                          'Tĩnh'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
