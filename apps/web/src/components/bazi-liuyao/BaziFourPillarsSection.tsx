import { useEffect } from 'react';
import { ArrowRight, Coins } from 'lucide-react';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import { sacredAudio } from '../../lib/sacredAudio';
import type { WebBaziViewModel } from '../../types/viewModels';
import { TermHelpPopover } from '../ui/term-help-popover';
import {
  BRANCH_HANZI,
  DayMasterStrengthGaugeSvg,
  ELEMENT_VISUAL_META,
  FiveElementsPentagonSvg,
  STEM_HANZI,
} from '../BaziVisualizations';
import {
  BRANCH_INTERACTION_LABEL,
  PHU_UC_METHOD_LABEL,
  PILLAR_POS_LABEL,
  STEM_INTERACTION_LABEL,
  SYNTHESIS_MODE_LABEL,
} from './baziLiuyaoLabels';
import { BaziStrengthSection } from './BaziStrengthSection';

const STELE_PILLAR_HEADER: Readonly<Record<string, string>> = {
  Năm: 'NĂM',
  Tháng: 'THÁNG',
  Ngày: 'NGÀY (NHẬT CHỦ)',
  Giờ: 'GIỜ',
};

export interface BaziMissingPromptProps {
  mode: 'realm5' | 'stacked' | 'bazi-only';
  onOpenCalibration?: () => void;
  onSwitchToLiuyao: () => void;
}

export function BaziMissingPrompt({
  mode,
  onOpenCalibration,
  onSwitchToLiuyao,
}: BaziMissingPromptProps) {
  return (
    <section aria-labelledby="bazi-missing-heading" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="vm-card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="vm-section-index">Tứ Trụ Bát Tự · Cá nhân hóa</span>
          <h2 id="bazi-missing-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }}>
            Khắc ngày giờ sinh để lập chính xác 4 Bia Đá Tứ Trụ cá nhân
          </h2>
          <p className="vm-subtitle">
            Tứ Trụ Tử Bình cần chính xác ngày, tháng, năm và giờ sinh thật của bạn để tính Nhật Chủ,
            Ngũ Hành Dụng Thần và chu kỳ Đại Vận 10 năm.
          </p>
        </div>
      </div>

      {onOpenCalibration && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-primary"
            style={{ minHeight: '44px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenCalibration();
            }}
          >
            <span>Khắc ngày giờ sinh</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>

          {mode === 'realm5' && (
            <button
              type="button"
              className="vm-btn"
              style={{ minHeight: '44px' }}
              onClick={onSwitchToLiuyao}
            >
              <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Quay lại Gieo Quẻ hỏi việc</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export interface BaziFourPillarsSectionProps {
  bazi: WebBaziViewModel;
  isInvariantOnly: boolean;
  showScholarlyXRay: boolean;
  effectiveScoreBps: number;
  scorePct: string;
  strengthRatio: number;
  isBorderlineStrength: boolean;
  shouldReduceMotion: boolean;
}

export function BaziFourPillarsSection({
  bazi,
  isInvariantOnly,
  showScholarlyXRay,
  effectiveScoreBps,
  scorePct,
  strengthRatio,
  isBorderlineStrength,
  shouldReduceMotion,
}: BaziFourPillarsSectionProps) {
  useEffect(() => {
    void ensureClassicalCjkFont();
  }, []);

  const visibleStemInteractions = (bazi.interactions?.stemInteractions ?? []).filter(
    (si) => !isInvariantOnly || !si.positions.includes('hour'),
  );
  const visibleBranchInteractions = (bazi.interactions?.branchInteractions ?? []).filter(
    (bi) => !isInvariantOnly || !bi.positions.includes('hour'),
  );
  const invariantBranchByPos: Record<'year' | 'month' | 'day', string> = {
    year: bazi.pillars[0]?.branchVi ?? '',
    month: bazi.pillars[1]?.branchVi ?? '',
    day: bazi.pillars[2]?.branchVi ?? '',
  };
  const visibleThanSat = (bazi.thanSat ?? []).flatMap((ts) => {
    if (!isInvariantOnly) return [ts];
    const invPositions = ts.pillarPositions.filter(
      (pos): pos is 'year' | 'month' | 'day' => pos !== 'hour',
    );
    if (invPositions.length === 0) return [];
    const invBranches = Array.from(
      new Set(invPositions.map((pos) => invariantBranchByPos[pos]).filter(Boolean)),
    );
    return [{ ...ts, pillarPositions: invPositions, branchesVi: invBranches }];
  });

  return (
    <section aria-labelledby="bazi-card-heading">
      <div className="vm-card-header">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 id="bazi-card-heading" className="vm-section-title">
              <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
                Bát Tự
              </span>
              Tứ Trụ Tử Bình · Nhật Chủ {bazi.dayMasterStemVi} ({bazi.dayMasterElement})
            </h3>
            <TermHelpPopover term="Tứ Trụ Tử Bình · Nhật Chủ">
              Bát Tự quy đổi Năm–Tháng–Ngày–Giờ sinh thành 4 cặp Can Chi (8 chữ). Nhật Chủ là hành của ngày sinh, đại diện cho chính bạn.
            </TermHelpPopover>
          </div>
          <p className="vm-subtitle">
            Đo lường vượng suy nguyên khí bản mệnh, xác định Dụng Thần cân bằng Ngũ Hành và cách ứng dụng vào nhịp sống thường ngày.
          </p>
        </div>
        {isInvariantOnly ? (
          <div className="inline-flex items-center gap-1.5">
            <span className="vm-badge vm-badge-gold">3 trụ theo ngày · chưa khóa giờ</span>
            <TermHelpPopover term="3 trụ theo ngày · chưa khóa giờ">
              Khi chưa rõ giờ sinh, hệ thống tính Năm – Tháng – Ngày tại 12:00 và ẩn Trụ Giờ. Ba trụ này có thể đổi nếu ngày sinh gần ranh giới tiết khí hoặc giờ sinh nằm trong 23:00–23:59.
            </TermHelpPopover>
          </div>
        ) : (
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
            {showScholarlyXRay ? ` (${effectiveScoreBps} bps)` : ''}
          </span>
        )}
      </div>

      {isInvariantOnly && (
        <div
          className="vm-callout vm-callout-gold"
          role="status"
          style={{ marginBottom: '0.9rem', fontSize: '0.9rem' }}
        >
          <strong>CHƯA RÕ GIỜ SINH:</strong> Đang hiển thị 3 trụ Năm – Tháng – Ngày tính tại 12:00 và ẩn Trụ Giờ. Năm/Tháng có thể đổi gần ranh giới tiết khí; Trụ Ngày có thể đổi nếu sinh trong 23:00–23:59. Nhập giờ sinh để dùng đúng giờ bạn biết.
        </div>
      )}

      {/* Strength Bar (GPU scaleX only) — hidden when hour is unconfirmed */}
      {!isInvariantOnly && (
        <BaziStrengthSection
          bazi={bazi}
          effectiveScoreBps={effectiveScoreBps}
          scorePct={scorePct}
          strengthRatio={strengthRatio}
          isBorderlineStrength={isBorderlineStrength}
          shouldReduceMotion={shouldReduceMotion}
        />
      )}

      {/* 4 Pillars Vertical Stele Grid ("Bia Đá Tứ Trụ": 2x2 on < 1024px, 4 cols on >= 1024px — 0px overflow) */}
      <div
        role="region"
        aria-label="Bảng Tứ Trụ Bát Tự"
        tabIndex={0}
        className="vm-bazi-pillars-grid bazi-stele-grid"
      >
        {bazi.pillars.map((p) => {
          const isMaskedHourPillar = isInvariantOnly && p.roleVi === 'Giờ';
          const steleHeader = STELE_PILLAR_HEADER[p.roleVi] ?? p.roleVi.toLocaleUpperCase('vi-VN');

          if (isMaskedHourPillar) {
            return (
              <div
                key={p.roleVi}
                data-testid="bazi-masked-hour-pillar"
                data-stele-pillar={p.roleVi}
                className="bazi-stele-card"
              >
                {/* 1. Top header */}
                <div className="bazi-stele-head" data-stele-stratum="header">
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {steleHeader}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 500 }}>
                    Chưa rõ giờ
                  </div>
                </div>

                {/* 2. Upper stele placeholder (Thiên Can) */}
                <div className="bazi-stele-stratum" data-stele-stratum="upper-stem">
                  <span
                    className="bazi-stele-hanzi"
                    data-stele-hanzi="stem"
                    aria-hidden="true"
                    style={{
                      fontSize: '24px',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--hairline-rule)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    —
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                    Chưa rõ · Chưa khóa giờ
                  </span>
                </div>

                {/* 3. Hairline divider */}
                <hr
                  className="bazi-stele-divider"
                  data-stele-stratum="divider"
                  aria-hidden="true"
                />

                {/* 4. Lower stele placeholder (Địa Chi) */}
                <div className="bazi-stele-stratum" data-stele-stratum="lower-branch">
                  <span
                    className="bazi-stele-hanzi"
                    data-stele-hanzi="branch"
                    aria-hidden="true"
                    style={{
                      fontSize: '24px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--hairline-rule)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    —
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    Chờ khóa giờ sinh
                  </span>
                </div>

                {/* 5. Base plinth */}
                <div className="bazi-stele-plinth" data-stele-stratum="plinth">
                  <div style={{ color: 'var(--ink-muted)' }}>
                    Nhập giờ sinh để hiển thị đầy đủ Trụ Giờ
                  </div>
                  {showScholarlyXRay && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Không vong: —
                    </div>
                  )}
                </div>
              </div>
            );
          }

          const isDayMasterPillar = p.roleVi === 'Ngày';
          const stemMeta = p.stemElement !== '—' ? ELEMENT_VISUAL_META[p.stemElement] : null;
          const branchMeta = p.branchElement !== '—' ? ELEMENT_VISUAL_META[p.branchElement] : null;
          const stemHan = STEM_HANZI[p.stemVi] ?? p.stemVi[0] ?? '';
          const branchHan = BRANCH_HANZI[p.branchVi] ?? p.branchVi[0] ?? '';

          return (
            <div
              key={p.roleVi}
              data-testid={isDayMasterPillar ? 'bazi-day-master-pillar' : `bazi-pillar-${p.roleVi}`}
              data-stele-pillar={p.roleVi}
              className={
                isDayMasterPillar
                  ? 'bazi-stele-card bazi-stele-day-master relative overflow-hidden'
                  : 'bazi-stele-card'
              }
            >
              {isDayMasterPillar && (
                <span
                  aria-hidden="true"
                  data-testid="bazi-day-master-top-cap"
                  className="bazi-stele-day-master-cap pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                />
              )}
              {/* 1. Top header: Pillar role + quiet Thập Thần */}
              <div className="bazi-stele-head" data-stele-stratum="header">
                <div
                  className="mono"
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    color: isDayMasterPillar ? 'var(--astral-gold-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {steleHeader}
                  {isDayMasterPillar && <span className="sr-only"> — TRỤ NGÀY · BẠN</span>}
                </div>
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: isDayMasterPillar ? 600 : 500,
                    color: isDayMasterPillar ? 'var(--vermilion-ink)' : 'var(--ink-secondary)',
                  }}
                >
                  {p.tenGodStemVi}
                </div>
              </div>

              {/* 2. Upper stele: Thiên Can Hanzi (24px) + Vietnamese name + subtle element ring/badge */}
              <div className="bazi-stele-stratum" data-stele-stratum="upper-stem">
                <span
                  className="bazi-stele-hanzi"
                  data-stele-hanzi="stem"
                  aria-hidden="true"
                  style={{
                    fontSize: '24px',
                    background: stemMeta?.softBg ?? 'var(--bg-recessed)',
                    border: `1px solid ${stemMeta?.color ?? 'var(--hairline-rule)'}`,
                    color: stemMeta?.color ?? 'var(--ink-deep)',
                  }}
                >
                  {stemHan}
                </span>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '0.28rem',
                  }}
                >
                  <span className={`elem-${p.stemElement}`} style={{ fontSize: '0.875rem', fontWeight: 700 }}>
                    {p.stemVi}
                  </span>
                  {p.stemElement !== '—' && (
                    <span
                      className={`elem-pill-${p.stemElement}`}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.04rem 0.36rem',
                        borderRadius: '999px',
                        lineHeight: 1.3,
                      }}
                    >
                      {p.stemElement}
                    </span>
                  )}
                </div>
              </div>

              {/* 3. Hairline divider separating Thiên Can & Địa Chi */}
              <hr
                className="bazi-stele-divider"
                data-stele-stratum="divider"
                aria-hidden="true"
              />

              {/* 4. Lower stele: Địa Chi Hanzi (24px) + Vietnamese name + subtle element badge */}
              <div className="bazi-stele-stratum" data-stele-stratum="lower-branch">
                <span
                  className="bazi-stele-hanzi"
                  data-stele-hanzi="branch"
                  aria-hidden="true"
                  style={{
                    fontSize: '24px',
                    borderRadius: 'var(--radius-sm)',
                    background: branchMeta?.softBg ?? 'var(--bg-recessed)',
                    border: `1px solid ${branchMeta?.color ?? 'var(--hairline-rule)'}`,
                    color: branchMeta?.color ?? 'var(--ink-deep)',
                  }}
                >
                  {branchHan}
                </span>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '0.28rem',
                  }}
                >
                  <span className={`elem-${p.branchElement}`} style={{ fontSize: '0.875rem', fontWeight: 700 }}>
                    {p.branchVi}
                  </span>
                  {p.branchElement !== '—' && (
                    <span
                      className={`elem-pill-${p.branchElement}`}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.04rem 0.36rem',
                        borderRadius: '999px',
                        lineHeight: 1.3,
                      }}
                    >
                      {p.branchElement}
                    </span>
                  )}
                </div>
              </div>

              {/* 5. Base plinth: Tàng Can rows + Trường Sinh / Nạp Âm */}
              <div className="bazi-stele-plinth" data-stele-stratum="plinth">
                {p.hiddenStems.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.18rem',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--ink-muted)',
                        fontWeight: 600,
                        textAlign: 'center',
                      }}
                    >
                      Tàng Can
                    </div>
                    {p.hiddenStems.map((hs) => (
                      <div
                        key={hs.stemVi}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          gap: '0.25rem',
                          minWidth: 0,
                        }}
                      >
                        <span
                          className={`elem-${hs.elementVi}`}
                          style={{ fontWeight: 600, overflowWrap: 'anywhere' }}
                        >
                          {hs.stemVi} ({hs.tenGodVi})
                        </span>
                        <span
                          className="mono"
                          style={{
                            flexShrink: 0,
                            color: isDayMasterPillar ? 'var(--ink-secondary)' : 'var(--ink-muted)',
                          }}
                        >
                          {hs.weightPct}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    borderTop: p.hiddenStems.length > 0 ? '1px dashed var(--hairline-subtle)' : undefined,
                    paddingTop: p.hiddenStems.length > 0 ? '0.35rem' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.16rem',
                  }}
                >
                  {p.trangSinhVi && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                      Trường Sinh: <strong>{p.trangSinhVi}</strong>
                    </div>
                  )}
                  <div style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    {p.napAmVi}
                  </div>
                  {showScholarlyXRay && (
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.75rem',
                        color: isDayMasterPillar ? 'var(--ink-secondary)' : 'var(--ink-muted)',
                      }}
                    >
                      Không vong: {p.tuanKhongVi}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual Telemetry: Semicircular Strength Gauge + Interactive 5-Elements Sinh/Khắc Pentagon */}
      <div
        style={{
          marginTop: '1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
          gap: '0.75rem',
        }}
      >
        {!isInvariantOnly && (
          <DayMasterStrengthGaugeSvg
            scoreBps={effectiveScoreBps}
            strengthClass={bazi.strengthClass}
            strengthLabelVi={bazi.strengthLabelVi}
            dayMasterStemVi={bazi.dayMasterStemVi}
            dayMasterElement={bazi.dayMasterElement}
          />
        )}
        <FiveElementsPentagonSvg bazi={bazi} isInvariantOnly={isInvariantOnly} />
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
          <span className="inline-flex items-center gap-1.5 mr-1 align-middle">
            <strong>Điều Hậu Dụng Thần (Cùng Thông Bảo Giám):</strong>
            <TermHelpPopover term="Điều Hậu & Dụng Thần">
              Dụng Thần là ngũ hành lá số đang cần nhất để cân bằng (như mùa hè nóng cần Thủy — gọi là Điều Hậu). Hỷ Thần hỗ trợ thêm, còn Kỵ Thần là hành đang dư cần tiết chế.
            </TermHelpPopover>
          </span>{' '}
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

      {/* Phù Ức / Thông Quan / Tổng Hợp Dụng Thần — hidden when hour is unconfirmed */}
      {!isInvariantOnly && (bazi.dungThanSynthesis || bazi.phuUcDungThan) && (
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
            <div className="inline-flex items-center gap-1.5">
              <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                Dụng Thần &amp; Hỷ Kỵ Thần
              </strong>
              <TermHelpPopover term="Dụng Thần & Hỷ Kỵ Thần">
                Dụng Thần là ngũ hành lá số đang cần nhất để cân bằng (như mùa hè nóng cần Thủy — gọi là Điều Hậu). Hỷ Thần hỗ trợ thêm, còn Kỵ Thần là hành đang dư cần tiết chế.
              </TermHelpPopover>
            </div>
            <span className="vm-badge vm-badge-gold">
              {bazi.dungThanSynthesis
                ? (SYNTHESIS_MODE_LABEL[bazi.dungThanSynthesis.priorityMode] ?? 'Tổng hợp Bát Tự')
                : PHU_UC_METHOD_LABEL[bazi.phuUcDungThan!.method]}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <span className={`vm-badge elem-pill-${(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.dungThanElementVi}`}>
              Dụng Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.dungThanElementVi}
            </span>
            <span className={`vm-badge elem-pill-${(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.hyThanElementVi}`}>
              Hỷ Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.hyThanElementVi}
            </span>
            {bazi.dungThanSynthesis?.nhanThanElementVi && (
              <span className="vm-badge">
                Nhàn Thần: {bazi.dungThanSynthesis.nhanThanElementVi}
              </span>
            )}
            {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.kyThanElementsVi.length > 0 && (
              <span className="vm-badge vm-badge-vermilion">
                Kỵ Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.kyThanElementsVi.join(', ')}
              </span>
            )}
            {bazi.phuUcDungThan && bazi.phuUcDungThan.thieuHanhElementsVi.length > 0 && (
              <span className="vm-badge">
                Thiếu hành: {bazi.phuUcDungThan.thieuHanhElementsVi.join(', ')}
              </span>
            )}
          </div>

          <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
            {bazi.dungThanSynthesis?.benhDuocSummaryVi || bazi.phuUcDungThan?.summaryVi}
          </p>
        </div>
      )}

      {/* Tương tác Can Chi (Hợp – Xung – Hình – Hại – Phá) & Cách Cục Bát Tự */}
      {(bazi.interactions || bazi.strengthBreakdown) && (
        <div
          className="vm-callout"
          style={{
            marginTop: '0.85rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
            <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
              Tương Tác Can Chi &amp; Cách Cục Bát Tự
            </strong>
            {bazi.strengthBreakdown?.monthPhaseVi && (
              <span className="vm-badge">
                Nguyệt Lệnh: {bazi.strengthBreakdown.monthPhaseVi}
                {!isInvariantOnly &&
                bazi.strengthBreakdown.specialPatternLabelVi &&
                bazi.strengthBreakdown.specialPattern !== 'NONE'
                  ? ` · ${bazi.strengthBreakdown.specialPatternLabelVi}`
                  : ''}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {visibleStemInteractions.map((si, idx) => (
              <span key={`si-${idx}`} className="vm-badge">
                {STEM_INTERACTION_LABEL[si.kind] ?? si.kind}: {si.stemsVi.join('–')}
                {si.resultElementVi ? ` (${si.resultElementVi})` : ''}
              </span>
            ))}
            {visibleBranchInteractions.map((bi, idx) => (
              <span
                key={`bi-${idx}`}
                className={`vm-badge ${
                  bi.kind === 'LUC_XUNG' || bi.kind === 'TAM_HINH' || bi.kind === 'LUC_HAI'
                    ? 'vm-badge-vermilion'
                    : 'vm-badge-gold'
                }`}
              >
                {BRANCH_INTERACTION_LABEL[bi.kind] ?? bi.kind}: {bi.branchesVi.join('–')}
                {bi.resultElementVi ? ` → ${bi.resultElementVi}` : ''}
              </span>
            ))}
            {visibleStemInteractions.length === 0 && visibleBranchInteractions.length === 0 && (
              <span className="vm-badge">
                Cách Cục bình hòa (không xung hình mạnh trong {isInvariantOnly ? '3 trụ theo ngày' : 'nội cục'})
              </span>
            )}
          </div>
          {bazi.luuNien && (
            <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
              Lưu Niên {bazi.luuNien.targetYear}: <strong>{bazi.luuNien.pillar.labelVi}</strong> (
              {bazi.luuNien.stemTenGod} · {bazi.luuNien.napAmVi} · {bazi.luuNien.truongSinhVi})
              {bazi.luuNguyet && bazi.luuNguyet.length === 12
                ? ` · Đủ 12 Lưu Nguyệt theo Tiết Khí`
                : ''}
            </div>
          )}
        </div>
      )}

      {/* Thai Nguyên, Mệnh Cung & Khởi Đại Vận */}
      {(bazi.taiYuan || (!isInvariantOnly && (bazi.mingGong || bazi.daiVanStartAge > 0 || bazi.daiVanStartDetail))) && (
        <div
          style={{
            marginTop: '0.85rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(170px, 100%), 1fr))',
            gap: '0.6rem',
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
                Thai Nguyên
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                {bazi.taiYuan.labelVi}
              </div>
            </div>
          )}

          {!isInvariantOnly && bazi.mingGong && (
            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.7rem 0.85rem',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Mệnh Cung (Tử Bình)
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                {bazi.mingGong.labelVi}
              </div>
            </div>
          )}

          {!isInvariantOnly && (
            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.7rem 0.85rem',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Khởi Đại Vận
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
          )}
        </div>
      )}

      {/* Chu kỳ Đại Vận 10 năm — hidden when hour is unconfirmed */}
      {!isInvariantOnly && bazi.daiVanList.length > 0 && (
        <div style={{ marginTop: '0.95rem' }}>
          <div
            className="mono flex items-center gap-1.5"
            style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}
          >
            <span>Chu kỳ Đại Vận 10 năm</span>
            <TermHelpPopover term="Chu kỳ Đại Vận 10 năm">
              Mỗi thẻ là một chặng 10 năm với bối cảnh năng lượng khác nhau. Gặp Đại Vận mang hành Dụng/Hỷ Thần thường hanh thông hơn.
            </TermHelpPopover>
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
                {showScholarlyXRay && dv.tuanKhongVi && (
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
      {visibleThanSat.length > 0 && (
        <div style={{ marginTop: '0.95rem' }}>
          <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
            {isInvariantOnly ? 'Thần Sát trong 3 Trụ theo ngày' : 'Thần Sát trong Tứ Trụ'}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
              gap: '0.6rem',
            }}
          >
            {visibleThanSat.map((ts) => {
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
  );
}
