import { Compass, Dices, Sparkles, BookOpen } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { LiveThienThoiSnapshot } from '../lib/qualityGovernor';
import { sacredAudio } from '../lib/sacredAudio';
import { DEMO_PRESETS, type BirthProfileState } from '../lib/urlState';

export interface ThienThoiThresholdOverlayProps {
  thienThoi: LiveThienThoiSnapshot;
  hasActiveProfile: boolean;
  activeProfileName: string;
  onOpenCalibration: () => void;
  onResumeReading: () => void;
  onOpenQuickDivination: () => void;
  onSelectPreset: (presetProfile: BirthProfileState) => void;
}

const PRESET_SHORT_LABELS: Record<string, string> = {
  'saigon-1968': 'Sài Gòn 1968',
  'hue-1985-leap': 'Huế 1985',
  'hanoi-hcmc-1996': 'Hà Nội - TP.HCM 1996',
};

export function ThienThoiThresholdOverlay({
  thienThoi,
  hasActiveProfile,
  activeProfileName,
  onOpenCalibration,
  onResumeReading,
  onOpenQuickDivination,
  onSelectPreset,
}: ThienThoiThresholdOverlayProps) {
  const shouldReduceMotion = useReducedMotion();
  const trimmedName = activeProfileName.trim();

  return (
    <section
      className="vm-threshold-stage"
      aria-label="Không gian Thiên Thời đương lệnh"
    >
      {/* Top Horizon: Balanced Left Almanac Inscription & Right Sanctuary Epigraph */}
      <div className="vm-threshold-top-bar">
        <m.aside
          className="vm-threshold-almanac"
          aria-label="Lịch Thiên Thời đương lệnh"
          initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              flexWrap: 'wrap',
              marginBottom: '0.42rem',
            }}
          >
            <span
              className="vm-section-index"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>THIÊN THỜI ĐƯƠNG LỆNH</span>
            </span>
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
              {thienThoi.solarDateLabel}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.38rem',
              marginBottom: '0.45rem',
            }}
          >
            <span className="vm-badge vm-badge-gold">Tiết khí: {thienThoi.solarTermVi}</span>
            <span className="vm-badge vm-badge-vermilion">{thienThoi.lunarDateLabel}</span>
          </div>

          <p
            className="mono"
            style={{
              margin: '0 0 0.38rem',
              fontSize: '0.875rem',
              fontWeight: 700,
              color: 'var(--ink-deep)',
              lineHeight: 1.45,
            }}
          >
            Giờ {thienThoi.hourCanChiVi} · Ngày {thienThoi.dayCanChiVi} · Năm {thienThoi.yearCanChiVi}
          </p>

          <p
            style={{
              margin: 0,
              fontSize: '0.9375rem',
              lineHeight: 1.6,
              color: 'var(--ink-secondary)',
              maxWidth: '42ch',
            }}
          >
            {thienThoi.auspiciousGuidanceVi}
          </p>
        </m.aside>

        <m.aside
          className="vm-threshold-epigraph"
          aria-label="Châm ngôn Tĩnh Thất Quan Tượng"
          initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="vm-section-index" style={{ marginBottom: '0.18rem' }}>
            KHÂM THIÊN GIÁM · ĐẠI VIỆT
          </div>
          <div
            className="vm-brush-heading"
            style={{ fontSize: '1.65rem', marginBottom: '0.2rem' }}
          >
            Quan Thiên · Định Tâm
          </div>
          <p
            style={{
              margin: '0 0 0.24rem',
              fontFamily: 'var(--font-display)',
              fontSize: '0.90625rem',
              fontWeight: 700,
              color: 'var(--ink-deep)',
              lineHeight: 1.45,
              textWrap: 'balance',
            }}
          >
            « Thuần tâm quán tượng · Thuận thời định việc »
          </p>
          <p
            style={{
              margin: 0,
              fontSize: '0.84375rem',
              lineHeight: 1.55,
              color: 'var(--ink-muted)',
              textWrap: 'pretty',
            }}
          >
            Lấy lịch pháp cổ thư soi sáng cốt cách, lấy hành động thực tế chuyển hóa vận trình.
          </p>
        </m.aside>
      </div>

      {/* Pure Unobstructed Center Stage for 3D Hỗn Thiên La Kinh Ngọc Lũ */}
      <div
        aria-hidden="true"
        className="vm-threshold-spacer"
      />

      {/* Bottom Frameless Silk-Mist Ceremonial Altar (Zero Collision with 3D Disc) */}
      <m.div
        className="vm-threshold-cta-dock"
        role="region"
        aria-label="Bàn lễ khai mở mệnh bàn"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.24rem' }}>
          <h2 className="vm-hero-title">
            <span className="vm-han-seal vm-han-seal-lg" aria-hidden="true" lang="zh-Hant">
              運
            </span>
            <span>Tịnh Tâm Quán Mệnh</span>
          </h2>
          <span className="vm-hero-subrule">Khai Mở Thiên Cơ · Tử Vi · Tứ Trụ · Chu Dịch</span>
          <p className="vm-hero-lead">
            Luận giải cốt cách, sự nghiệp, tài chính và vận trình từng tháng từ 14 Chính Tinh, Tứ Trụ &amp; Chu Dịch cổ thư.
          </p>
        </div>

        {hasActiveProfile && (
          <div
            style={{
              fontSize: '0.875rem',
              fontFamily: 'var(--font-display)',
              color: 'var(--astral-gold-ink)',
              fontWeight: 700,
              letterSpacing: '0.03em',
            }}
          >
            Đang lưu giữ tinh bàn: {trimmedName || 'Hồ sơ cá nhân'}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.65rem',
            width: '100%',
            marginTop: '0.15rem',
          }}
        >
          <button
            id="vm-open-calibration-btn"
            type="button"
            className="vm-btn vm-btn-primary vm-btn-ceremonial"
            style={{ minHeight: '48px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenCalibration();
            }}
          >
            <Sparkles size={17} strokeWidth={1.5} aria-hidden="true" />
            <span>Khai Mở Mệnh Bàn</span>
          </button>

          {hasActiveProfile && (
            <button
              type="button"
              className="vm-btn vm-btn-ink vm-btn-ceremonial"
              style={{ minHeight: '48px' }}
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onResumeReading();
              }}
            >
              <BookOpen size={17} strokeWidth={1.5} aria-hidden="true" />
              <span>Xem Tiếp Lá Số</span>
            </button>
          )}

          <button
            type="button"
            className="vm-btn vm-btn-ceremonial"
            style={{ minHeight: '48px', boxShadow: 'none' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenQuickDivination();
            }}
          >
            <Dices size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Gieo Quẻ Hỏi Việc Ngay</span>
          </button>
        </div>

        <div className="vm-preset-inline-row">
          <span
            style={{
              fontSize: '0.8125rem',
              fontFamily: 'var(--font-display)',
              color: 'var(--ink-muted)',
              fontWeight: 600,
              letterSpacing: '0.03em',
            }}
          >
            Tinh bàn mẫu:
          </span>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.25rem',
            }}
          >
            {DEMO_PRESETS.map((preset) => {
              const shortLabel = PRESET_SHORT_LABELS[preset.id] ?? preset.title;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className="vm-preset-ghost-btn"
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    onSelectPreset(preset.profile);
                  }}
                >
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </m.div>
    </section>
  );
}
