import { Briefcase, CalendarRange, Compass, HeartPulse } from 'lucide-react';
import { describeBirthHour, describeTemporalBirth } from '../lib/textDossier';
import type { BirthProfileState } from '../lib/urlState';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../types/viewModels';
import { NumerologyConvergenceCard } from './NumerologyConvergenceCard';

export interface ExecutiveSummaryCardProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
}

function formatCompactStars(stars: WebStarViewModel[]): string {
  if (stars.length === 0) return '';
  return stars
    .map((s) => {
      const bright = s.brightness ? ` (${s.brightness})` : '';
      return `${s.name}${bright}`;
    })
    .join(', ');
}

function formatPalaceStarBadge(
  palace: WebPalaceViewModel,
  oppositePalace?: WebPalaceViewModel,
): string {
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    return formatCompactStars(palace.majorStars);
  }
  const borrowed = formatCompactStars(palace.borrowedMajorStars);
  if (borrowed && oppositePalace) {
    return `Vô Chính Diệu · mượn ${borrowed} (${oppositePalace.branchVi})`;
  }
  return 'Vô Chính Diệu';
}

function ensurePeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function scorePalaceVitality(palace: WebPalaceViewModel): number {
  let score = 62;
  for (const s of palace.majorStars) {
    if (s.brightness === 'Miếu') score += 11;
    else if (s.brightness === 'Vượng') score += 8;
    else if (s.brightness === 'Đắc') score += 4;
    else if (s.brightness === 'Hãm') score -= 7;
    if (s.sihuaTransform === 'Hóa Lộc') score += 9;
    else if (s.sihuaTransform === 'Hóa Khoa') score += 7;
    else if (s.sihuaTransform === 'Hóa Quyền') score += 6;
    else if (s.sihuaTransform === 'Hóa Kỵ') score -= 8;
  }
  if (palace.voChinhDieu) score -= 3;
  if (palace.tuLinhPresent.length >= 2) score += 5;
  return Math.max(32, Math.min(96, Math.round(score)));
}

export function ExecutiveSummaryCard({ profile, bundle }: ExecutiveSummaryCardProps) {
  const birthHour = describeBirthHour(profile);
  const { solarClock } = describeTemporalBirth(bundle.temporal, birthHour);
  const { activeSheet, bazi, domainSections, temporal } = bundle;
  const palaces = activeSheet.palacesByBranch;

  const menhPalace = palaces[activeSheet.menhBranch]!;
  const oppMenhPalace = palaces[(activeSheet.menhBranch + 6) % 12]!;
  const thanPalace = palaces[activeSheet.thanBranch]!;

  const quanPalace =
    palaces.find((p) => p.palaceName === 'Quan Lộc') ??
    palaces[(activeSheet.menhBranch + 4) % 12]!;
  const oppQuanPalace = palaces[(quanPalace.branchIndex + 6) % 12]!;

  const taiPalace =
    palaces.find((p) => p.palaceName === 'Tài Bạch') ??
    palaces[(activeSheet.menhBranch + 8) % 12]!;
  const oppTaiPalace = palaces[(taiPalace.branchIndex + 6) % 12]!;

  const phuThePalace =
    palaces.find((p) => p.palaceName === 'Phu Thê') ??
    palaces[(activeSheet.menhBranch + 10) % 12]!;
  const oppPhuThePalace = palaces[(phuThePalace.branchIndex + 6) % 12]!;

  const tatAchPalace =
    palaces.find((p) => p.palaceName === 'Tật Ách') ??
    palaces[(activeSheet.menhBranch + 5) % 12]!;

  const tuanTrietLabel = [
    menhPalace.tuanTrung ? 'Tuần Trung' : '',
    menhPalace.trietLo ? 'Triệt Lộ' : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const quanSection = domainSections.find((s) => s.id === 'quan-loc');
  const taiSection = domainSections.find((s) => s.id === 'tai-dien');
  const phuTheSection = domainSections.find((s) => s.id === 'phu-the');
  const healthSection = domainSections.find((s) => s.id === 'co-dia-dieu-hau');

  const luuNienSummary = activeSheet.luuNienSummary;
  const focusYear = luuNienSummary?.targetYear ?? profile.targetYear ?? new Date().getFullYear();
  const yearCanChi = luuNienSummary?.yearCanChiVi ?? String(focusYear);
  const nominalAge = luuNienSummary?.nominalAge ?? Math.max(1, focusYear - profile.year + 1);
  const luuNienPalace =
    luuNienSummary !== undefined
      ? palaces[luuNienSummary.luuNienPalaceBranch]
      : palaces.find((p) => p.palaceName === 'Mệnh');
  const daiHanPalace =
    luuNienSummary?.activeDaiHanPalaceBranch !== null &&
    luuNienSummary?.activeDaiHanPalaceBranch !== undefined
      ? palaces[luuNienSummary.activeDaiHanPalaceBranch]
      : menhPalace;

  const menhProse = menhPalace.voChinhDieu
    ? `Cung Mệnh đặt tại ${menhPalace.stemVi} ${menhPalace.branchVi} thuộc thế Vô Chính Diệu, mượn lực từ đối cung ${oppMenhPalace.palaceName} nên tâm thế rất linh hoạt trước biến động.${
        menhPalace.tamKhongTypes.length > 0
          ? ` Hội ${menhPalace.tamKhongTypes.join(', ')} giúp bạn dễ nhìn thoáng và chuyển hóa áp lực.`
          : ''
      } Hậu vận gắn liền với vai trò ở cung ${thanPalace.palaceName}, kết hợp nền tảng ${activeSheet.napAmVi} và ${activeSheet.cucNameVi} tạo độ bền vững lâu dài.`
    : `Cung Mệnh an tại ${menhPalace.stemVi} ${menhPalace.branchVi} tạo phong thái chủ động và bản lĩnh riêng${
        tuanTrietLabel ? `, có ${tuanTrietLabel} giữ nhịp độ điềm tĩnh` : ''
      }. Hậu vận xoay quanh cung ${thanPalace.palaceName}, hòa quyện giữa bản mệnh ${activeSheet.napAmVi} và nhịp độ của ${activeSheet.cucNameVi} giúp nội lực ngày càng chín muồi.`;

  const careerAdvice = ensurePeriod(
    quanSection?.items[0]?.actionableAdviceVi ??
      'Sự nghiệp bền vững nhất khi đi theo hướng tích lũy chuyên môn sâu và quy trình rõ ràng.',
  );
  const wealthAdvice = ensurePeriod(
    taiSection?.items[0]?.actionableAdviceVi ??
      'Dòng tiền ổn định khi ưu tiên tích lũy kỷ luật và phân bổ tài sản thực chất.',
  );

  const familyAdvice = ensurePeriod(
    phuTheSection?.items[0]?.actionableAdviceVi ??
      'Đời sống tình cảm hài hòa khi giữ đối thoại thẳng thắn và tôn trọng nhịp riêng của bạn đời.',
  );
  const healthAdvice = ensurePeriod(
    bazi.dieuHauSummaryVi ||
      healthSection?.items[0]?.actionableAdviceVi ||
      'Cần giữ nếp sinh hoạt điều độ theo mùa để dưỡng bền nguyên khí.',
  );

  const sihuaSummarySentence =
    activeSheet.luuNienSihua.length > 0
      ? `Dòng dịch chuyển trong năm tập trung ở ${activeSheet.luuNienSihua
          .slice(0, 2)
          .map((sh) => `${sh.transform} tại cung ${sh.palaceName}`)
          .join(' và ')}.`
      : 'Nhịp vận hạn trong năm diễn tiến tương đối bình ổn, thuận lợi để củng cố nền tảng sẵn có.';

  const migrationSentence = temporal.migration?.isSignificantMigration
    ? ` Việc lập nghiệp xa nơi sinh khoảng ${Math.round(temporal.migration.distanceMeters / 1000)} km cũng tiếp thêm sinh khí cho cung ${palaces[temporal.migration.palaceBranch]?.palaceName ?? 'Thiên Di'}.`
    : '';

  const cardTitleStyle: React.CSSProperties = {
    margin: '0 0 0.55rem',
    fontSize: '1.125rem',
    fontWeight: 700,
    lineHeight: 1.35,
    color: 'var(--scroll-ink, var(--ink-deep))',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  };

  const badgeRowStyle: React.CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '0.4rem',
    marginBottom: '0.65rem',
  };

  const bodyProseStyle: React.CSSProperties = {
    margin: 0,
    maxWidth: '60ch',
    fontSize: '1.0625rem',
    lineHeight: 1.78,
    color: 'var(--scroll-secondary, var(--ink-secondary))',
  };

  const firstDaiVan = bazi.daiVanList[0];
  const effectiveDungThan = bazi.dungThanSynthesis?.dungThanElementVi
    ? bazi.dungThanSynthesis
    : (bazi.phuUcDungThan ?? bazi.dungThanSynthesis);
  const lunarActive = temporal.lunarActive;
  const pillarsLabel = bazi.pillars.map((p) => `${p.stemVi} ${p.branchVi}`).join(' · ');
  const lunarYearLabel = temporal.pillars.lunarYearPillar?.labelVi?.trim() ?? '';
  const yearPillar = bazi.pillars[0];
  const baziYearLabel =
    yearPillar && yearPillar.stemVi && yearPillar.branchVi
      ? `${yearPillar.stemVi.trim()} ${yearPillar.branchVi.trim()}`
      : '';
  const isValidCanChiLabel = (val: string) =>
    Boolean(val) && !val.includes('—') && !/chưa rõ|chưa khóa/i.test(val);
  const hasLapXuanDivergence =
    isValidCanChiLabel(lunarYearLabel) &&
    isValidCanChiLabel(baziYearLabel) &&
    lunarYearLabel !== baziYearLabel;

  return (
    <section className="vm-exec-summary" aria-labelledby="exec-summary-heading">
      <div className="vm-card-header" style={{ marginBottom: '0.85rem' }}>
        <div>
          <span className="vm-section-index">TÓM TẮT NHANH · ĐỌC TRONG 1 PHÚT</span>
          <h2 id="exec-summary-heading" className="vm-section-title" style={{ marginTop: '0.25rem' }}>
            {profile.fullName.trim()
              ? `Tổng Luận Bản Mệnh · ${profile.fullName.trim()}`
              : 'Tổng Luận Bản Mệnh & Thời Vận'}
          </h2>
          <p className="vm-subtitle">
            Chắt lọc cốt cách tiên thiên, hướng đi sự nghiệp – tài chính, hòa khí gia đạo và điểm nhấn thực tế năm {focusYear}.
          </p>
        </div>
        <span className="vm-badge vm-badge-vermilion">
          {`${activeSheet.cucNameVi} · ${activeSheet.napAmVi}`}
        </span>
      </div>

      {/* Calibrated Astronomical & Bát Tự Core Strip */}
      <div className="vm-calibrated-strip" aria-label="Thông số Tinh Bàn và Tứ Trụ chuẩn hóa">
        <div className="vm-calibrated-cell">
          <span className="vm-calibrated-label">Âm lịch &amp; Tiết khí</span>
          <strong className="vm-calibrated-val">
            {String(lunarActive.lunarDay).padStart(2, '0')}/
            {String(lunarActive.lunarMonth).padStart(2, '0')}
            {lunarActive.isLeapMonth ? ' Nhuận' : ''} · {temporal.pillars.lunarYearPillar.labelVi} · Tiết{' '}
            {temporal.solarTerm.termNameVi}
          </strong>
          {hasLapXuanDivergence && (
            <span
              data-testid="exec-lap-xuan-caveat"
              className="vm-badge vm-badge-gold"
              style={{ marginTop: '0.25rem', width: 'fit-content' }}
            >
              {`Lập Xuân: Âm lịch ${lunarYearLabel} · Bát Tự ${baziYearLabel}`}
            </span>
          )}
        </div>
        <div className="vm-calibrated-cell">
          <span className="vm-calibrated-label">{solarClock ? 'Giờ mặt trời thực' : 'Giờ sinh'}</span>
          <strong className="vm-calibrated-val mono">
            {solarClock ?? birthHour.label}
          </strong>
        </div>
        <div className="vm-calibrated-cell">
          <span className="vm-calibrated-label">Tứ Trụ Bát Tự</span>
          <strong className="vm-calibrated-val">{pillarsLabel}</strong>
        </div>
        <div className="vm-calibrated-cell">
          <span className="vm-calibrated-label">Đại Vận &amp; Dụng Thần</span>
          <strong className="vm-calibrated-val">
            {firstDaiVan ? `Khởi ${firstDaiVan.startAge}–${firstDaiVan.endAge} tuổi (${firstDaiVan.labelVi})` : `Khởi ${bazi.daiVanStartAge} tuổi`}
            {effectiveDungThan ? ` · Dụng ${effectiveDungThan.dungThanElementVi}, Hỷ ${effectiveDungThan.hyThanElementVi}` : ''}
          </strong>
        </div>
      </div>

      {/* 4-Pillar Vitality Ring Telemetry Strip */}
      <div
        data-testid="exec-vitality-rings"
        aria-label="Chỉ số trực quan 4 trục lá số"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))',
          gap: '0.65rem',
          marginBottom: '1rem',
        }}
      >
        {[
          { label: 'Cốt cách · Mệnh', palace: menhPalace, color: 'var(--vermilion-ink)' },
          { label: 'Sự nghiệp · Quan', palace: quanPalace, color: 'var(--jade-ink)' },
          { label: 'Tài chính · Tài', palace: taiPalace, color: 'var(--astral-gold-ink)' },
          { label: 'Gia đạo · Phu Thê', palace: phuThePalace, color: 'var(--elem-thuy)' },
        ].map((axis) => {
          const val = scorePalaceVitality(axis.palace);
          const circ = 2 * Math.PI * 20;
          const dashOffset = circ * (1 - val / 100);
          return (
            <div
              key={axis.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-fine)',
                background: 'var(--bg-canvas)',
              }}
            >
              <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="var(--border-fine)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke={axis.color}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={circ.toFixed(1)}
                  strokeDashoffset={dashOffset.toFixed(1)}
                  transform="rotate(-90 24 24)"
                />
                <text
                  x="24"
                  y="24.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--ink-deep)"
                >
                  {val}
                </text>
              </svg>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-deep)', lineHeight: 1.25 }}>
                  {axis.label}
                </div>
                <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', marginTop: '0.15rem' }}>
                  Cung {axis.palace.branchVi}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="vm-exec-grid">
        {/* 01: Cốt cách Mệnh / Thân & Cục */}
        <article className="vm-exec-row" style={{ borderTop: 'none', paddingTop: 0 }}>
          <h3 style={cardTitleStyle}>
            <Compass size={18} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Cốt cách Mệnh / Thân &amp; Cục số</span>
          </h3>

          <div style={badgeRowStyle}>
            <span className="vm-badge vm-badge-vermilion">
              Mệnh {menhPalace.branchVi}: {formatPalaceStarBadge(menhPalace, oppMenhPalace)}
            </span>
            <span className="vm-badge">
              Thân cư {thanPalace.palaceName} ({thanPalace.branchVi})
            </span>
            <span className="vm-badge vm-badge-gold">
              {`Nhật chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) · ${bazi.strengthLabelVi}`}
            </span>
          </div>

          <p style={bodyProseStyle}>{menhProse}</p>
        </article>

        {/* 02: Sự nghiệp & Tài chính */}
        <article className="vm-exec-row" style={{ borderTop: 'none', paddingTop: 0 }}>
          <h3 style={cardTitleStyle}>
            <Briefcase size={18} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Sự nghiệp &amp; Tài chính</span>
          </h3>

          <div style={badgeRowStyle}>
            <span className="vm-badge vm-badge-vermilion">
              Quan Lộc ({quanPalace.branchVi}): {formatPalaceStarBadge(quanPalace, oppQuanPalace)}
            </span>
            <span className="vm-badge vm-badge-gold">
              Tài Bạch ({taiPalace.branchVi}): {formatPalaceStarBadge(taiPalace, oppTaiPalace)}
            </span>
          </div>

          <p style={bodyProseStyle}>
            {careerAdvice} {wealthAdvice}
          </p>
        </article>

        {/* 03: Gia đạo & Sức khỏe */}
        <article className="vm-exec-row">
          <h3 style={cardTitleStyle}>
            <HeartPulse size={18} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Gia đạo &amp; Sức khỏe</span>
          </h3>

          <div style={badgeRowStyle}>
            <span className="vm-badge vm-badge-vermilion">
              Phu Thê ({phuThePalace.branchVi}): {formatPalaceStarBadge(phuThePalace, oppPhuThePalace)}
            </span>
            <span className="vm-badge">Tật Ách ({tatAchPalace.branchVi})</span>
            {bazi.dieuHauGodsVi.length > 0 && (
              <span className="vm-badge vm-badge-consensus">
                Khí cân bằng: {bazi.dieuHauGodsVi.join(', ')}
              </span>
            )}
          </div>

          <p style={bodyProseStyle}>
            {familyAdvice} {healthAdvice}
          </p>
        </article>

        {/* 04: Trọng tâm năm hiện tại */}
        <article className="vm-exec-row">
          <h3 style={cardTitleStyle}>
            <CalendarRange size={18} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>
              Trọng tâm năm {focusYear} ({yearCanChi} · {nominalAge} tuổi Âm)
            </span>
          </h3>

          <div style={badgeRowStyle}>
            <span className="vm-badge vm-badge-vermilion">
              Lưu Niên: {luuNienPalace?.palaceName ?? 'Mệnh'} ({luuNienPalace?.branchVi ?? menhPalace.branchVi})
            </span>
            {daiHanPalace && (
              <span className="vm-badge vm-badge-gold">
                Đại Hạn: {daiHanPalace.palaceName} ({daiHanPalace.daiHanStartAge}-{daiHanPalace.daiHanEndAge}t)
              </span>
            )}
            {activeSheet.luuNienSihua.slice(0, 2).map((sh) => (
              <span key={`${sh.transform}-${sh.starName}`} className="vm-badge">
                {sh.transform}: {sh.starName}
              </span>
            ))}
          </div>

          <p style={bodyProseStyle}>
            Năm {focusYear} đặt trọng tâm tại cung {luuNienPalace?.palaceName ?? 'Mệnh'}, song hành cùng nhịp Đại Hạn ở
            cung {daiHanPalace?.palaceName ?? menhPalace.palaceName}. {sihuaSummarySentence}
            {migrationSentence}
          </p>
        </article>
      </div>

      {(bundle.numerology || bundle.convergence) && (
        <div style={{ marginTop: '1rem' }}>
          <NumerologyConvergenceCard
            numerology={bundle.numerology}
            convergence={bundle.convergence}
            defaultExpanded={false}
          />
        </div>
      )}
    </section>
  );
}
