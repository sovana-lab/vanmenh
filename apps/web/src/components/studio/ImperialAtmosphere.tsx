import { useMemo } from 'react';

const SHICHEN_LABELS = [
  'GIỜ TÝ · 23:00–01:00',
  'GIỜ SỬU · 01:00–03:00',
  'GIỜ DẦN · 03:00–05:00',
  'GIỜ MÃO · 05:00–07:00',
  'GIỜ THÌN · 07:00–09:00',
  'GIỜ TỴ · 09:00–11:00',
  'GIỜ NGỌ · 11:00–13:00',
  'GIỜ MÙI · 13:00–15:00',
  'GIỜ THÂN · 15:00–17:00',
  'GIỜ DẬU · 17:00–19:00',
  'GIỜ TUẤT · 19:00–21:00',
  'GIỜ HỢI · 21:00–23:00',
] as const;

const TWELVE_BRANCHES_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

function getCurrentShichenLabel(): string {
  const hour = new Date().getHours();
  const idx = Math.floor(((hour + 1) % 24) / 2);
  return SHICHEN_LABELS[idx] ?? SHICHEN_LABELS[0];
}

export interface ImperialAtmosphereProps {
  /** 'landing' spans slightly wider architectural rails; 'studio' frames the central sanctuary stage */
  variant?: 'landing' | 'studio';
}

/**
 * Khâm Thiên Giám & Sắc Phong Đại Việt full-bleed architectural backdrop.
 * Zero external assets, pointer-events-none, aria-hidden, hidden rails under 1280px for low-end mobile speed.
 */
export function ImperialAtmosphere({ variant = 'studio' }: ImperialAtmosphereProps) {
  const shichenLabel = useMemo(() => getCurrentShichenLabel(), []);

  return (
    <div
      aria-hidden="true"
      data-testid="imperial-atmosphere"
      className="vm-print-hide print:hidden pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <style>{`
        @keyframes vm-constellation-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes vm-oil-lamp-breath {
          0%, 100% { opacity: 0.92; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.03); }
        }
        .vm-constellation-drift {
          transform-origin: 720px 420px;
          animation: vm-constellation-spin 150s linear infinite;
          will-change: transform;
        }
        .vm-oil-lamp-pulse {
          transform-origin: 50% 18%;
          animation: vm-oil-lamp-breath 14s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .vm-constellation-drift,
          .vm-oil-lamp-pulse {
            animation: none !important;
            will-change: auto;
          }
        }
        :root[data-graphics-quality='low'] .vm-constellation-drift,
        :root[data-graphics-quality='low'] .vm-oil-lamp-pulse {
          animation: none !important;
          will-change: auto;
        }
      `}</style>

      {/* 1. Warm Oil-Lamp Sanctuary Radial Glow (PC >= 1024px to avoid Helio P35 full-viewport mobile overdraw) */}
      <div className="vm-atmosphere-glow vm-oil-lamp-pulse hidden lg:block absolute inset-0" />

      {/* 2. Subtle Full-Bleed Khâm Thiên Giám / Trống Đồng Ngọc Lũ Celestial Astrolabe Rings (PC >= 1024px) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="vm-atmosphere-rings hidden lg:block absolute inset-0 h-full w-full"
      >
        {/* Ultra-slow ambient constellation drift layer (>= 120s GPU transform rotation) */}
        <g className="vm-constellation-drift" fill="none" stroke="currentColor">
          <circle cx="720" cy="420" r="618" strokeWidth="0.45" strokeDasharray="2 14" opacity="0.32" />
          <circle cx="720" cy="420" r="492" strokeWidth="0.4" strokeDasharray="1 18" opacity="0.28" />
          {Array.from({ length: 12 }, (_, i) => {
            const angle = ((i * 30 - 75) * Math.PI) / 180;
            const r = i % 2 === 0 ? 492 : 618;
            const cx = 720 + Math.cos(angle) * r;
            const cy = 420 + Math.sin(angle) * r;
            return (
              <circle
                key={`star-${i}`}
                cx={cx}
                cy={cy}
                r={i % 3 === 0 ? 2.1 : 1.3}
                fill="currentColor"
                stroke="none"
                opacity={i % 3 === 0 ? 0.65 : 0.42}
              />
            );
          })}
          {/* Subtle connecting constellation hairlines on outer perimeter */}
          <polyline
            points="1080,170 1165,245 1218,358 1192,475"
            strokeWidth="0.55"
            opacity="0.3"
          />
          <polyline
            points="355,660 278,582 232,468 258,348"
            strokeWidth="0.55"
            opacity="0.28"
          />
        </g>

        <g transform="translate(720 420)" fill="none" stroke="currentColor">
          {/* Outer celestial horizon rings */}
          <circle r="640" strokeWidth="0.7" strokeDasharray="3 9" opacity="0.45" />
          <circle r="560" strokeWidth="0.8" opacity="0.55" />
          <circle r="548" strokeWidth="0.5" opacity="0.35" />
          <circle r="440" strokeWidth="0.6" strokeDasharray="1 6" opacity="0.4" />
          <circle r="310" strokeWidth="0.6" opacity="0.3" />

          {/* 24 Solar Term radial ticks */}
          {Array.from({ length: 24 }, (_, i) => {
            const angle = (i * 15 * Math.PI) / 180;
            const isMajor = i % 2 === 0;
            const r1 = isMajor ? 536 : 548;
            const r2 = 560;
            return (
              <line
                key={`tick-${i}`}
                x1={Math.cos(angle) * r1}
                y1={Math.sin(angle) * r1}
                x2={Math.cos(angle) * r2}
                y2={Math.sin(angle) * r2}
                strokeWidth={isMajor ? '1.1' : '0.6'}
                opacity={isMajor ? '0.65' : '0.35'}
              />
            );
          })}

          {/* 12 Earthly Branches celestial markers on the far wings */}
          {TWELVE_BRANCHES_HAN.map((glyph, i) => {
            const angle = ((i * 30 - 90) * Math.PI) / 180;
            const x = Math.cos(angle) * 598;
            const y = Math.sin(angle) * 598;
            return (
              <text
                key={glyph}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="currentColor"
                stroke="none"
                fontSize="13"
                opacity="0.55"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {glyph}
              </text>
            );
          })}

          {/* Subtle cardinal crosshairs reaching the wings */}
          <line x1="-680" y1="0" x2="-470" y2="0" strokeWidth="0.7" opacity="0.45" />
          <line x1="470" y1="0" x2="680" y2="0" strokeWidth="0.7" opacity="0.45" />
        </g>
      </svg>

      {/* 3. Left & Right Golden Editorial Hairline Rails with Live Thiên Thời Marks (PC >= 1280px) */}
      <div
        className={
          variant === 'landing'
            ? 'hidden xl:flex fixed inset-y-0 left-0 right-0 mx-auto max-w-[1440px] justify-between px-5'
            : 'hidden xl:flex fixed inset-y-0 left-0 right-0 mx-auto max-w-[1380px] justify-between px-5'
        }
      >
        {/* Left Golden Rail */}
        <div className="relative flex flex-col items-center justify-between py-24 w-7">
          <span className="vm-rail-line absolute inset-y-16 left-1/2 -translate-x-1/2 w-px" />
          <span className="vm-rail-diamond relative z-10 h-1.5 w-1.5 rotate-45" />
          <span className="vm-rail-inscription relative z-10">
            THIÊN THỜI · {shichenLabel}
          </span>
          <span className="vm-rail-diamond relative z-10 h-1.5 w-1.5 rotate-45" />
        </div>

        {/* Right Golden Rail */}
        <div className="relative flex flex-col items-center justify-between py-24 w-7">
          <span className="vm-rail-line absolute inset-y-16 left-1/2 -translate-x-1/2 w-px" />
          <span className="vm-rail-diamond relative z-10 h-1.5 w-1.5 rotate-45" />
          <span className="vm-rail-inscription relative z-10">
            KHÂM THIÊN GIÁM · ĐÌNH BÁT PHONG · SẮC PHONG ĐẠI VIỆT
          </span>
          <span className="vm-rail-diamond relative z-10 h-1.5 w-1.5 rotate-45" />
        </div>
      </div>
    </div>
  );
}
