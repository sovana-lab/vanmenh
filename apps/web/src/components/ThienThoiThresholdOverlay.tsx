import { BookOpen, ChevronDown, Compass, Dices, Sparkles } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { LiveThienThoiSnapshot } from '../lib/qualityGovernor';
import { sacredAudio } from '../lib/sacredAudio';
import { DEMO_PRESETS, type BirthProfileState } from '../lib/urlState';

export interface ThienThoiThresholdOverlayProps {
  thienThoi: LiveThienThoiSnapshot;
  hasActiveProfile: boolean;
  activeProfileName: string;
  stageSlotRef?: (el: HTMLElement | null) => void;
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
  stageSlotRef,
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
      {/* Top: Single Centered Slim Almanac Bar (Zero 4-Corner Scatter) */}
      <div className="vm-threshold-top-bar">
        <m.aside
          className="vm-threshold-almanac"
          aria-label="Lịch Thiên Thời đương lệnh"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="vm-almanac-row">
            <span className="vm-badge vm-badge-gold">
              <Compass size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Tiết khí: {thienThoi.solarTermVi}</span>
            </span>
            <span className="vm-badge vm-badge-vermilion">{thienThoi.lunarDateLabel}</span>
            <span className="vm-almanac-canchi">
              Giờ {thienThoi.hourCanChiVi} · Ngày {thienThoi.dayCanChiVi} · Năm {thienThoi.yearCanChiVi}
            </span>
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
              {thienThoi.solarDateLabel}
            </span>
          </div>

          <p className="vm-almanac-guidance-desktop">{thienThoi.auspiciousGuidanceVi}</p>

          <details className="vm-almanac-disclosure">
            <summary>
              <span>Lời khuyên giờ {thienThoi.hourCanChiVi}</span>
              <ChevronDown size={14} strokeWidth={1.7} className="vm-almanac-chevron" aria-hidden="true" />
            </summary>
            <p style={{ margin: '0.3rem 0 0', textAlign: 'center', lineHeight: 1.5 }}>
              {thienThoi.auspiciousGuidanceVi}
            </p>
          </details>
        </m.aside>
      </div>

      {/* Middle: Pure Unobstructed 3D Stage Slot measured by stageAnchor.ts */}
      <div
        ref={stageSlotRef}
        aria-hidden="true"
        className="vm-stage-slot vm-threshold-spacer"
      />

      {/* Bottom: Clean Frameless Ceremonial Altar */}
      <m.div
        className="vm-threshold-cta-dock"
        role="region"
        aria-label="Bàn lễ khai mở mệnh bàn"
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
          <h1 className="vm-hero-title">
            <span className="vm-han-seal vm-han-seal-lg" aria-hidden="true" lang="zh-Hant">
              運
            </span>
            <span>Tịnh Tâm Quán Mệnh</span>
          </h1>
          <p className="vm-hero-lead">
            Luận giải cốt cách, sự nghiệp, tài chính và vận trình từng tháng từ Tử Vi, Tứ Trụ &amp; Chu Dịch cổ thư.
          </p>
        </div>

        {hasActiveProfile && (
          <div
            style={{
              fontSize: '0.875rem',
              fontFamily: 'var(--font-display)',
              color: 'var(--astral-gold-ink)',
              fontWeight: 700,
              letterSpacing: '0.02em',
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
            gap: '0.55rem',
            width: '100%',
            marginTop: '0.1rem',
          }}
        >
          <button
            id="vm-open-calibration-btn"
            type="button"
            className="vm-btn vm-btn-primary vm-btn-ceremonial"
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
            style={{ boxShadow: 'none' }}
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
              fontFamily: 'var(--font-sans)',
              color: 'var(--ink-muted)',
              fontWeight: 600,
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
              gap: '0.2rem',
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
