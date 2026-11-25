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
      {/* Top-Left Whisper Almanac Plaque (leaves center 55%+ open for 3D Hỗn Thiên La Kinh) */}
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
            marginBottom: '0.5rem',
          }}
        >
          <span className="vm-section-index" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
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
            gap: '0.4rem',
            marginBottom: '0.6rem',
          }}
        >
          <span className="vm-badge vm-badge-gold">Tiết khí: {thienThoi.solarTermVi}</span>
          <span className="vm-badge vm-badge-vermilion">{thienThoi.lunarDateLabel}</span>
        </div>

        <p
          className="mono"
          style={{
            margin: '0 0 0.5rem',
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--ink-deep)',
            lineHeight: 1.5,
          }}
        >
          Giờ {thienThoi.hourCanChiVi} · Ngày {thienThoi.dayCanChiVi} · Năm {thienThoi.yearCanChiVi}
        </p>

        <p
          style={{
            margin: 0,
            fontSize: '0.9375rem',
            lineHeight: 1.62,
            color: 'var(--ink-secondary)',
            maxWidth: '42ch',
          }}
        >
          {thienThoi.auspiciousGuidanceVi}
        </p>
      </m.aside>

      {/* Bottom-Center Ceremonial Altar Dock */}
      <m.div
        className="vm-threshold-cta-dock"
        role="region"
        aria-label="Bàn lễ khai mở mệnh bàn"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        {hasActiveProfile && (
          <div
            style={{
              fontSize: '0.875rem',
              color: 'var(--astral-gold-ink)',
              fontWeight: 600,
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
          }}
        >
          <button
            id="vm-open-calibration-btn"
            type="button"
            className="vm-btn vm-btn-primary vm-btn-ceremonial"
            style={{ minHeight: '44px' }}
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
              style={{ minHeight: '44px' }}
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
            className="vm-btn"
            style={{ minHeight: '44px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenQuickDivination();
            }}
          >
            <Dices size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Gieo Quẻ Hỏi Việc Ngay</span>
          </button>
        </div>

        <div
          style={{
            width: '100%',
            paddingTop: '0.65rem',
            borderTop: '1px solid var(--border-fine)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <span
            style={{
              fontSize: '0.8125rem',
              color: 'var(--ink-muted)',
              fontWeight: 600,
            }}
          >
            Khám phá nhanh tinh bàn mẫu:
          </span>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
            }}
          >
            {DEMO_PRESETS.map((preset) => {
              const shortLabel = PRESET_SHORT_LABELS[preset.id] ?? preset.title;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '44px' }}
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
