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

const PHU_UC_METHOD_LABEL: Record<
  NonNullable<WebBaziViewModel['phuUcDungThan']>['method'],
  string
> = {
  THONG_QUAN: 'Thông Quan Phù Ức',
  PHU_UC: 'Phù Ức Cân Bằng',
  CAN_BANG_DIEU_TIET: 'Trung Hòa Điều Tiết',
};

const PILLAR_POS_LABEL: Record<'year' | 'month' | 'day' | 'hour', string> = {
  year: 'Năm',
  month: 'Tháng',
  day: 'Ngày',
  hour: 'Giờ',
};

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
              Đo lường vượng suy nguyên khí bản mệnh, xác định Dụng Thần cân bằng Ngũ Hành và cách ứng dụng vào nhịp sống thường ngày.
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
              {p.trangSinhVi && (
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                  Trường Sinh: <strong>{p.trangSinhVi}</strong>
                </div>
              )}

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

        {/* Phù Ức / Thông Quan Dụng Thần */}
        {bazi.phuUcDungThan && (
          <div
            className="vm-callout"
            style={{
              marginTop: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                Dụng Thần &amp; Hỷ Kỵ Thần
              </strong>
              <span className="vm-badge vm-badge-gold">
                {PHU_UC_METHOD_LABEL[bazi.phuUcDungThan.method]}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <span className={`vm-badge elem-pill-${bazi.phuUcDungThan.dungThanElementVi}`}>
                Dụng Thần: {bazi.phuUcDungThan.dungThanElementVi}
              </span>
              <span className={`vm-badge elem-pill-${bazi.phuUcDungThan.hyThanElementVi}`}>
                Hỷ Thần: {bazi.phuUcDungThan.hyThanElementVi}
              </span>
              {bazi.phuUcDungThan.kyThanElementsVi.length > 0 && (
                <span className="vm-badge vm-badge-vermilion">
                  Kỵ Thần: {bazi.phuUcDungThan.kyThanElementsVi.join(', ')}
                </span>
              )}
              {bazi.phuUcDungThan.thieuHanhElementsVi.length > 0 && (
                <span className="vm-badge">
                  Thiếu hành: {bazi.phuUcDungThan.thieuHanhElementsVi.join(', ')}
                </span>
              )}
            </div>

            <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
              {bazi.phuUcDungThan.summaryVi}
            </p>
          </div>
        )}

        {/* Thai Nguyên, Mệnh Cung & Khởi Đại Vận */}
        {(bazi.taiYuan || bazi.mingGong || bazi.daiVanStartAge > 0 || bazi.daiVanStartDetail) && (
          <div
            style={{
              marginTop: '0.85rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.65rem',
            }}
          >
            {bazi.taiYuan && (
              <div
                style={{
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.7rem 0.85rem',
                }}
              >
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  THAI NGUYÊN
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                  {bazi.taiYuan.labelVi}
                </div>
              </div>
            )}

            {bazi.mingGong && (
              <div
                style={{
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.7rem 0.85rem',
                }}
              >
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  MỆNH CUNG (TỬ BÌNH)
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                  {bazi.mingGong.labelVi}
                </div>
              </div>
            )}

            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.7rem 0.85rem',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                KHỞI ĐẠI VẬN
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--vermilion-ink)', marginTop: '0.2rem' }}>
                {bazi.daiVanStartDetail?.nominalStartAge ?? bazi.daiVanStartAge} tuổi mụ
              </div>
              {bazi.daiVanStartDetail && (
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                  {bazi.daiVanStartDetail.years} năm {bazi.daiVanStartDetail.months} tháng{' '}
                  {bazi.daiVanStartDetail.days} ngày · từ {bazi.daiVanStartDetail.startSolarIso}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Chu kỳ Đại Vận 10 năm */}
        {bazi.daiVanList.length > 0 && (
          <div style={{ marginTop: '0.95rem' }}>
            <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
              CHU KỲ ĐẠI VẬN 10 NĂM
            </div>
            <div
              role="region"
              aria-label="Chu kỳ Đại Vận Bát Tự"
              tabIndex={0}
              className="vm-timeline-strip"
              style={{ gap: '0.6rem', padding: '0.55rem' }}
            >
              {bazi.daiVanList.map((dv) => (
                <div
                  key={`${dv.startAge}-${dv.labelVi}`}
                  style={{
                    minWidth: '148px',
                    flexShrink: 0,
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.6rem 0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem',
                  }}
                >
                  <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-deep)' }}>
                    {dv.startAge}–{dv.endAge} tuổi
                  </div>
                  {dv.startYear !== undefined && dv.endYear !== undefined && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--astral-gold-ink)' }}>
                      {dv.startYear}–{dv.endYear}
                    </div>
                  )}
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                    {dv.labelVi} · <span style={{ fontWeight: 500, fontSize: '0.8125rem', color: 'var(--ink-secondary)' }}>{dv.tenGodVi}</span>
                  </div>
                  {dv.napAmVi && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                      {dv.napAmVi}
                    </div>
                  )}
                  {dv.tuanKhongVi && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Không vong: {dv.tuanKhongVi}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Thần Sát Bát Tự */}
        {bazi.thanSat && bazi.thanSat.length > 0 && (
          <div style={{ marginTop: '0.95rem' }}>
            <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
              THẦN SÁT TRONG TỨ TRỤ
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '0.6rem',
              }}
            >
              {bazi.thanSat.map((ts) => {
                const badgeClass =
                  ts.category === 'cat'
                    ? 'vm-badge-consensus'
                    : ts.category === 'hung'
                      ? 'vm-badge-vermilion'
                      : 'vm-badge-gold';
                const pillarText = ts.pillarPositions.map((pos) => PILLAR_POS_LABEL[pos] ?? pos).join(', ');
                return (
                  <div
                    key={`${ts.nameVi}-${ts.branchesVi.join('-')}`}
                    style={{
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-fine)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.7rem 0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span className={`vm-badge ${badgeClass}`}>{ts.nameVi}</span>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        Trụ {pillarText} ({ts.branchesVi.join(', ')})
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                      {ts.meaningVi}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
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
