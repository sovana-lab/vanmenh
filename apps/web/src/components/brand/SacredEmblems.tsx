import type { SVGProps } from 'react';
import type { FiveElementVi, ZiweiSchoolId } from '../../types/viewModels';

export type SacredEmblemId = 'ngu-hanh' | 'bat-quai' | 'truong-phai' | 'vong-thai-tue';

export interface SacredEmblemBaseProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number;
  label?: string;
}

const GOLD = 'var(--astral-gold, #D8B365)';
const GOLD_BRIGHT = 'var(--astral-gold-bright, #F0CF85)';
const VERMILION = 'var(--vermilion-anchor, #D43B21)';
const BRONZE = 'var(--bronze-patina, #4E7A6B)';
const SURFACE = 'var(--bg-surface, #1A1410)';

function a11yAttrs(label?: string) {
  if (label && label.trim().length > 0) {
    return { role: 'img' as const, 'aria-label': label.trim() };
  }
  return { 'aria-hidden': true as const };
}

/**
 * Ngũ Hành (5 Elements) — Generative pentagon + inner restraining star in Sơn Mài gold & 5 element accents.
 */
export function NguHanhEmblem({
  size = 32,
  label,
  className,
  ...rest
}: SacredEmblemBaseProps) {
  // 5 vertices on radius 16 centered at (24, 24), starting top (-90 deg) clockwise: Hỏa, Thổ, Kim, Thủy, Mộc
  const pts: Array<{ x: number; y: number; color: string }> = [
    { x: 24, y: 8, color: 'var(--elem-hoa, #F68D7E)' },
    { x: 39.2, y: 19.1, color: 'var(--elem-tho, #ECC66F)' },
    { x: 33.4, y: 36.9, color: 'var(--elem-kim, #E2E7F0)' },
    { x: 14.6, y: 36.9, color: 'var(--elem-thuy, #82C4FC)' },
    { x: 8.8, y: 19.1, color: 'var(--elem-moc, #74E8AA)' },
  ];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...a11yAttrs(label)}
      {...rest}
    >
      <circle cx="24" cy="24" r="21.5" fill={SURFACE} stroke={GOLD} strokeWidth="1.25" strokeOpacity="0.72" />
      <circle cx="24" cy="24" r="19" stroke={GOLD} strokeWidth="0.6" strokeOpacity="0.32" strokeDasharray="2 2" />
      {/* Outer Tương Sinh pentagon */}
      <polygon
        points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
        stroke={GOLD}
        strokeWidth="1.15"
        strokeOpacity="0.78"
        strokeLinejoin="round"
      />
      {/* Inner Tương Khắc star */}
      <polygon
        points={`${pts[0]!.x},${pts[0]!.y} ${pts[2]!.x},${pts[2]!.y} ${pts[4]!.x},${pts[4]!.y} ${pts[1]!.x},${pts[1]!.y} ${pts[3]!.x},${pts[3]!.y}`}
        stroke={GOLD_BRIGHT}
        strokeWidth="0.8"
        strokeOpacity="0.45"
        strokeLinejoin="round"
      />
      {/* Five element lacquer beads */}
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="3.2"
          fill={SURFACE}
          stroke={p.color}
          strokeWidth="1.6"
        />
      ))}
      <circle cx="24" cy="24" r="2.2" fill={VERMILION} />
    </svg>
  );
}

/**
 * Single Five-Element emblem badge (Kim, Mộc, Thủy, Hỏa, Thổ).
 */
export function NguHanhElementEmblem({
  element,
  size = 24,
  label,
  className,
  ...rest
}: SacredEmblemBaseProps & { element: FiveElementVi }) {
  const colorMap: Record<FiveElementVi, string> = {
    Kim: 'var(--elem-kim, #E2E7F0)',
    'Mộc': 'var(--elem-moc, #74E8AA)',
    'Thủy': 'var(--elem-thuy, #82C4FC)',
    'Hỏa': 'var(--elem-hoa, #F68D7E)',
    'Thổ': 'var(--elem-tho, #ECC66F)',
  };
  const stroke = colorMap[element] ?? GOLD;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...a11yAttrs(label)}
      {...rest}
    >
      <circle cx="16" cy="16" r="14" fill={SURFACE} stroke={stroke} strokeWidth="1.2" strokeOpacity="0.78" />
      {element === 'Kim' && (
        <>
          <circle cx="16" cy="16" r="7.5" stroke={stroke} strokeWidth="1.4" />
          <rect x="13" y="13" width="6" height="6" stroke={GOLD} strokeWidth="1.2" />
        </>
      )}
      {element === 'Mộc' && (
        <>
          <path d="M16 24V9" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M16 14C12.2 14 10 11.4 10.5 8.5C13.6 8.5 15.8 10.7 16 14Z" stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M16 18C19.8 18 22 15.4 21.5 12.5C18.4 12.5 16.2 14.7 16 18Z" stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
        </>
      )}
      {element === 'Thủy' && (
        <>
          <path d="M8.5 13.5C10.5 11.3 12.5 11.3 14.5 13.5C16.5 15.7 18.5 15.7 20.5 13.5C21.5 12.4 22.5 12 23.5 12.3" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.5 18.8C10.5 16.6 12.5 16.6 14.5 18.8C16.5 21 18.5 21 20.5 18.8C21.5 17.7 22.5 17.3 23.5 17.6" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {element === 'Hỏa' && (
        <path
          d="M16 7.5C18.5 11.2 21.5 13.8 21.5 17.5C21.5 20.8 19 23.5 16 23.5C13 23.5 10.5 20.8 10.5 17.5C10.5 14.8 12.2 12.6 13.8 10.8C14.1 12.6 15 13.6 16 13.8C15.5 11.6 15.6 9.6 16 7.5Z"
          stroke={stroke}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
      )}
      {element === 'Thổ' && (
        <>
          <rect x="9.5" y="9.5" width="13" height="13" rx="1.5" stroke={stroke} strokeWidth="1.4" />
          <path d="M12.5 16H19.5M16 12.5V19.5" stroke={GOLD} strokeWidth="1.35" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

// Canonical Bát Quái Tiên Thiên bitmasks (inner-to-outer: 1 = Yang solid, 0 = Yin broken)
const BAT_QUAI_ANGLES: ReadonlyArray<{ deg: number; bars: [number, number, number] }> = [
  { deg: 0, bars: [1, 1, 1] },   // Càn (Top)
  { deg: 45, bars: [1, 1, 0] },  // Tốn / Đoài symmetry
  { deg: 90, bars: [0, 1, 0] },  // Khảm
  { deg: 135, bars: [1, 0, 0] }, // Cấn
  { deg: 180, bars: [0, 0, 0] }, // Khôn (Bottom)
  { deg: 225, bars: [0, 0, 1] }, // Chấn
  { deg: 270, bars: [1, 0, 1] }, // Ly
  { deg: 315, bars: [0, 1, 1] }, // Đoài
];

/**
 * Bát Quái — Octagonal Sơn Mài seal with 8 trigrams & balanced Thái Cực center.
 */
export function BatQuaiEmblem({
  size = 32,
  label,
  className,
  ...rest
}: SacredEmblemBaseProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...a11yAttrs(label)}
      {...rest}
    >
      {/* Octagon outer bezel */}
      <polygon
        points="16.5,3 31.5,3 45,16.5 45,31.5 31.5,45 16.5,45 3,31.5 3,16.5"
        fill={SURFACE}
        stroke={GOLD}
        strokeWidth="1.25"
        strokeOpacity="0.82"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="10.2" stroke={GOLD} strokeWidth="0.85" strokeOpacity="0.5" />

      {/* 8 Trigrams */}
      {BAT_QUAI_ANGLES.map(({ deg, bars }, idx) => (
        <g key={idx} transform={`rotate(${deg} 24 24)`}>
          {bars.map((isYang, row) => {
            const y = 11.4 - row * 2.3;
            return isYang ? (
              <line
                key={row}
                x1="19.5"
                y1={y}
                x2="28.5"
                y2={y}
                stroke={GOLD_BRIGHT}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            ) : (
              <g key={row}>
                <line
                  x1="19.5"
                  y1={y}
                  x2="22.8"
                  y2={y}
                  stroke={GOLD}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <line
                  x1="25.2"
                  y1={y}
                  x2="28.5"
                  y2={y}
                  stroke={GOLD}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>
      ))}

      {/* Inner Thái Cực */}
      <circle cx="24" cy="24" r="7.2" fill={SURFACE} stroke={GOLD} strokeWidth="1" />
      <path
        d="M24 16.8 A7.2 7.2 0 0 1 24 31.2 A3.6 3.6 0 0 1 24 24 A3.6 3.6 0 0 0 24 16.8 Z"
        fill={GOLD}
        fillOpacity="0.88"
      />
      <circle cx="24" cy="20.4" r="1.1" fill={SURFACE} />
      <circle cx="24" cy="27.6" r="1.1" fill={GOLD} />
    </svg>
  );
}

/**
 * 3 Trường Phái — Unified triad or school-specific emblem (Nam Phái / Toàn Thư / Bắc Phái Phi Tinh).
 */
export function TruongPhaiEmblem({
  school,
  size = 32,
  label,
  className,
  ...rest
}: SacredEmblemBaseProps & { school?: ZiweiSchoolId }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...a11yAttrs(label)}
      {...rest}
    >
      <circle cx="24" cy="24" r="21.5" fill={SURFACE} stroke={GOLD} strokeWidth="1.25" strokeOpacity="0.8" />
      <circle cx="24" cy="24" r="17.5" stroke={GOLD} strokeWidth="0.65" strokeOpacity="0.35" />

      {school === 'nam-phai' && (
        <>
          {/* Tam Phương Tứ Chính triangle + axial cross */}
          <polygon
            points="24,8.5 38.5,33.5 9.5,33.5"
            stroke={GOLD_BRIGHT}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <line x1="24" y1="8.5" x2="24" y2="39.5" stroke={VERMILION} strokeWidth="1.15" strokeOpacity="0.85" />
          <circle cx="24" cy="24" r="3" fill={SURFACE} stroke={GOLD} strokeWidth="1.3" />
        </>
      )}

      {school === 'toan-thu' && (
        <>
          {/* Classical tablet / book seal */}
          <rect x="13" y="10" width="22" height="28" rx="2.5" stroke={GOLD_BRIGHT} strokeWidth="1.3" />
          <line x1="17.5" y1="16" x2="30.5" y2="16" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" />
          <line x1="17.5" y1="21.5" x2="30.5" y2="21.5" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" />
          <line x1="17.5" y1="27" x2="26.5" y2="27" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" />
          <rect x="26.5" y="29" width="5.5" height="5.5" rx="1" fill={VERMILION} />
        </>
      )}

      {school === 'bac-phai-phi-tinh' && (
        <>
          {/* Tứ Hóa 4-vector flying star seal */}
          <path d="M24 9V39M9 24H39" stroke={GOLD} strokeWidth="0.9" strokeOpacity="0.45" />
          <path
            d="M14 32L32 14M25 14H32V21"
            stroke={GOLD_BRIGHT}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="32" r="2.6" fill={VERMILION} />
          <circle cx="32" cy="14" r="2.6" fill={BRONZE} stroke={GOLD_BRIGHT} strokeWidth="1" />
        </>
      )}

      {!school && (
        <>
          {/* Three interlocking school circles */}
          <circle cx="24" cy="17.5" r="7.5" stroke={GOLD_BRIGHT} strokeWidth="1.25" />
          <circle cx="18.2" cy="27.5" r="7.5" stroke={VERMILION} strokeWidth="1.2" strokeOpacity="0.9" />
          <circle cx="29.8" cy="27.5" r="7.5" stroke={BRONZE} strokeWidth="1.2" />
          <circle cx="24" cy="24" r="2.3" fill={GOLD_BRIGHT} />
        </>
      )}
    </svg>
  );
}

/**
 * Vòng Thái Tuế — 12-branch Ngọc Lũ bronze wheel with Tam Hợp harmonic triangle.
 */
export function VongThaiTueEmblem({
  size = 32,
  label,
  className,
  ...rest
}: SacredEmblemBaseProps) {
  const ticks = Array.from({ length: 12 }, (_, idx) => idx * 30);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...a11yAttrs(label)}
      {...rest}
    >
      <circle cx="24" cy="24" r="21.5" fill={SURFACE} stroke={GOLD} strokeWidth="1.25" strokeOpacity="0.82" />
      <circle cx="24" cy="24" r="15.5" stroke={GOLD} strokeWidth="0.85" strokeOpacity="0.52" />

      {/* 12 Địa Chi ticks */}
      {ticks.map((deg) => (
        <line
          key={deg}
          x1="24"
          y1="4.5"
          x2="24"
          y2={deg % 120 === 0 ? '8.5' : '7'}
          stroke={deg % 120 === 0 ? VERMILION : GOLD}
          strokeWidth={deg % 120 === 0 ? '1.6' : '1'}
          strokeLinecap="round"
          transform={`rotate(${deg} 24 24)`}
        />
      ))}

      {/* Tam Hợp Thái Tuế triad (0°, 120°, 240°) */}
      <polygon
        points="24,9.5 36.6,31.3 11.4,31.3"
        stroke={GOLD_BRIGHT}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="9.5" r="2.2" fill={VERMILION} />
      <circle cx="36.6" cy="31.3" r="1.9" fill={GOLD_BRIGHT} />
      <circle cx="11.4" cy="31.3" r="1.9" fill={GOLD_BRIGHT} />
      <circle cx="24" cy="24" r="3" fill={SURFACE} stroke={GOLD} strokeWidth="1.15" />
    </svg>
  );
}

/**
 * Convenience dispatcher for all 4 sacred Sơn Mài emblems.
 */
export function SacredEmblem({
  name,
  ...props
}: SacredEmblemBaseProps & { name: SacredEmblemId }) {
  switch (name) {
    case 'ngu-hanh':
      return <NguHanhEmblem {...props} />;
    case 'bat-quai':
      return <BatQuaiEmblem {...props} />;
    case 'truong-phai':
      return <TruongPhaiEmblem {...props} />;
    case 'vong-thai-tue':
      return <VongThaiTueEmblem {...props} />;
  }
}
