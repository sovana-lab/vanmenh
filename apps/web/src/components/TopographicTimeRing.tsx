import { useMemo } from 'react';
import { m } from 'motion/react';
import type {
  MigrationAzimuthViewModel,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';

interface TopographicTimeRingProps {
  sheet: WebZiweiSheetViewModel;
  temporal: WebTemporalViewModel;
  selectedBranch: number;
  locationName?: string;
  showScholarlyXRay?: boolean;
  onSelectBranch: (branchIndex: number) => void;
}

/**
 * Generates an organic closed SVG contour path representing a single topographic elevation /
 * tree-ring layer, deterministically modulated by the chart's finite-ring invariants so every
 * individual's Time-Ring has unique cartographic character with 0% random jitter.
 */
function buildContourPath(
  cx: number,
  cy: number,
  baseRadius: number,
  ringIndex: number,
  seedPhase: number,
): string {
  const steps = 72;
  const pts: [number, number][] = [];
  for (let s = 0; s < steps; s++) {
    const theta = (s / steps) * Math.PI * 2;
    const harmonic1 = Math.sin(theta * 2 + seedPhase * 0.35 + ringIndex * 0.48) * (2.4 + ringIndex * 0.22);
    const harmonic2 = Math.cos(theta * 3 - seedPhase * 0.21 + ringIndex * 0.31) * (1.5 + ringIndex * 0.14);
    const harmonic3 = Math.sin(theta * 5 + ringIndex * 0.9) * 0.85;
    const r = baseRadius + harmonic1 + harmonic2 + harmonic3;
    // Slight cartographic ellipticity matching vanmenh-mark.svg
    const x = cx + r * 1.02 * Math.sin(theta);
    const y = cy - r * 0.97 * Math.cos(theta);
    pts.push([x, y]);
  }

  return (
    pts
      .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
      .join(' ') + ' Z'
  );
}

/**
 * Maps an azimuth in degrees (0° = North = Tý at top, clockwise: 90° = East = Mão, 180° = South = Ngọ)
 * onto SVG (x, y) coordinates.
 */
function polarFromNorthClockwise(cx: number, cy: number, radius: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + radius * Math.sin(rad), cy - radius * Math.cos(rad)];
}

function buildSectorPath(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startDeg: number,
  endDeg: number,
): string {
  const [x1, y1] = polarFromNorthClockwise(cx, cy, rOut, startDeg);
  const [x2, y2] = polarFromNorthClockwise(cx, cy, rOut, endDeg);
  const [x3, y3] = polarFromNorthClockwise(cx, cy, rIn, endDeg);
  const [x4, y4] = polarFromNorthClockwise(cx, cy, rIn, startDeg);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut} ${rOut} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rIn} ${rIn} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

function computeSunAzimuthDeg(formattedTime: string, fallbackBranch: number): number {
  const match = /^(\d{1,2}):(\d{2})/.exec(formattedTime.trim());
  if (!match) return fallbackBranch * 30;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return fallbackBranch * 30;
  return (((hh % 24) + mm / 60) / 24) * 360;
}

export function TopographicTimeRing({
  sheet,
  temporal,
  selectedBranch,
  locationName,
  showScholarlyXRay = false,
  onSelectBranch,
}: TopographicTimeRingProps) {
  const cx = 320;
  const cy = 320;
  const minR = 56;
  const maxR = 232;
  const ringStep = (maxR - minR) / 11;

  const seedPhase =
    temporal.pillars.lunarYearPillar.stemIndex * 1.7 +
    temporal.pillars.dayPillar.branchIndex * 0.9 +
    sheet.cucNumber * 1.3;

  const contours = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const radius = minR + idx * ringStep;
      return {
        branchIndex: idx,
        radius,
        d: buildContourPath(cx, cy, radius, idx, seedPhase),
      };
    });
  }, [ringStep, seedPhase]);

  const menhBranch = sheet.menhBranch;
  const quanBranch = (menhBranch + 4) % 12;
  const taiBranch = (menhBranch + 8) % 12;
  const diBranch = (menhBranch + 6) % 12;

  // Vermilion Cinnabar Anchor sits on the user's Mệnh azimuth and birth Shichen contour ring
  const shichenRingIdx = temporal.trueSolarTime.shichenBranch;
  const anchorRadius = minR + shichenRingIdx * ringStep;
  const menhAzimuthDeg = menhBranch * 30;
  const [anchorX, anchorY] = polarFromNorthClockwise(cx, cy, anchorRadius, menhAzimuthDeg);
  const sunAngleDeg = computeSunAzimuthDeg(temporal.trueSolarTime.formattedTime, shichenRingIdx);

  // Tam Phương Tứ Chính vertices on outer ring
  const [menhOuterX, menhOuterY] = polarFromNorthClockwise(cx, cy, maxR, menhBranch * 30);
  const [quanOuterX, quanOuterY] = polarFromNorthClockwise(cx, cy, maxR, quanBranch * 30);
  const [taiOuterX, taiOuterY] = polarFromNorthClockwise(cx, cy, maxR, taiBranch * 30);
  const [diOuterX, diOuterY] = polarFromNorthClockwise(cx, cy, maxR, diBranch * 30);

  const migration: MigrationAzimuthViewModel | null = temporal.migration;
  const showMigrationVector = Boolean(migration && migration.isSignificantMigration);
  const [migX, migY] = showMigrationVector && migration
    ? polarFromNorthClockwise(cx, cy, maxR + 14, migration.forwardAzimuthDeg)
    : [cx, cy];

  const activePalace = sheet.palacesByBranch[selectedBranch] ?? sheet.palacesByBranch[menhBranch]!;
  const activeRovingBranch = sheet.palacesByBranch.some((p) => p.branchIndex === selectedBranch)
    ? selectedBranch
    : menhBranch;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ position: 'relative' }}>
        <svg
          viewBox="0 0 640 640"
          width="100%"
          style={{ maxHeight: '540px', display: 'block', margin: '0 auto' }}
          role="group"
          aria-label="Biểu đồ tròn 12 cung theo giờ sinh thật"
        >
          <defs>
            <radialGradient id="vmTopoGlow" cx="50%" cy="50%" r="54%">
              <stop offset="0%" stopColor="var(--bg-elevated)" />
              <stop offset="75%" stopColor="var(--bg-surface)" />
              <stop offset="100%" stopColor="var(--bg-canvas)" />
            </radialGradient>
            <marker
              id="migrationArrowHead"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--astral-gold)" />
            </marker>
          </defs>

          {/* Warm Archival Cartographic Base */}
          <rect
            x="8"
            y="8"
            width="624"
            height="624"
            rx="8"
            fill="url(#vmTopoGlow)"
            stroke="var(--border-fine)"
            strokeWidth="1.5"
          />

          {/* Outer Geodesic Degree Compass Scale */}
          <circle cx={cx} cy={cy} r={264} fill="none" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="2 6" />
          <circle cx={cx} cy={cy} r={248} fill="none" stroke="var(--border-fine)" strokeWidth="0.8" />

          {/* Meridian & Parallel Crosshairs */}
          <line x1={cx} y1={48} x2={cx} y2={592} stroke="var(--ink-deep)" strokeOpacity="0.11" strokeWidth="1" strokeDasharray="4 6" />
          <line x1={48} y1={cy} x2={592} y2={cy} stroke="var(--ink-deep)" strokeOpacity="0.11" strokeWidth="1" strokeDasharray="4 6" />

          {/* 12 Sector Azimuth Spokes (30° per Earthly Branch) */}
          {sheet.palacesByBranch.map((palace) => {
            const deg = palace.branchIndex * 30;
            const [x1, y1] = polarFromNorthClockwise(cx, cy, minR - 14, deg);
            const [x2, y2] = polarFromNorthClockwise(cx, cy, maxR + 16, deg);
            const [lx, ly] = polarFromNorthClockwise(cx, cy, 282, deg);
            const isSelected = palace.branchIndex === selectedBranch;
            const isMenh = palace.isMenh;

            return (
              <g key={`spoke-${palace.branchIndex}`} pointerEvents="none">
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isMenh ? 'var(--vermilion-anchor)' : 'var(--ink-deep)'}
                  strokeOpacity={isMenh ? 0.45 : isSelected ? 0.35 : 0.1}
                  strokeWidth={isMenh || isSelected ? 1.5 : 0.8}
                />
                <text
                  x={lx}
                  y={ly - 5}
                  textAnchor="middle"
                  fill={isMenh ? 'var(--vermilion-ink)' : isSelected ? 'var(--ink-deep)' : 'var(--ink-secondary)'}
                  fontFamily="var(--font-sans)"
                  fontSize="11.5"
                  fontWeight={isMenh || isSelected ? 700 : 600}
                >
                  {palace.palaceName}
                </text>
                <text
                  x={lx}
                  y={ly + 10}
                  textAnchor="middle"
                  fill="var(--ink-muted)"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                >
                  {palace.branchVi} · {deg}°
                </text>
              </g>
            );
          })}

          {/* Tam Phương Tứ Chính Harmonics (Mệnh – Quan – Tài + Xung Chiếu Thiên Di) */}
          <polygon
            points={`${menhOuterX},${menhOuterY} ${quanOuterX},${quanOuterY} ${taiOuterX},${taiOuterY}`}
            fill="var(--astral-gold-soft)"
            stroke="var(--astral-gold)"
            strokeWidth="1.25"
            strokeOpacity="0.82"
            pointerEvents="none"
          />
          <line
            x1={menhOuterX}
            y1={menhOuterY}
            x2={diOuterX}
            y2={diOuterY}
            stroke="var(--vermilion-anchor)"
            strokeWidth="1.15"
            strokeOpacity="0.52"
            strokeDasharray="4 4"
            pointerEvents="none"
          />

          {/* 12 Concentric Topographic Time-Rings */}
          {contours.map((c) => {
            const isBirthRing = c.branchIndex === shichenRingIdx;
            const isSelectedRing = c.branchIndex === selectedBranch;
            const targetOpacity = 0.24 + ((11 - c.branchIndex) / 11) * 0.64;

            return (
              <m.path
                key={`ring-${c.branchIndex}`}
                d={c.d}
                fill="none"
                stroke={
                  isBirthRing
                    ? 'var(--vermilion-anchor)'
                    : isSelectedRing
                      ? 'var(--astral-gold)'
                      : 'var(--ink-deep)'
                }
                strokeWidth={isBirthRing ? 2.4 : isSelectedRing ? 2.1 : 1.35}
                initial={{ pathLength: 0.85, opacity: 0.2 }}
                animate={{
                  pathLength: 1,
                  opacity: isBirthRing ? 0.88 : isSelectedRing ? 0.92 : targetOpacity,
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                pointerEvents="none"
              />
            );
          })}

          {/* Solar Azimuth Needle */}
          <m.g
            initial={false}
            animate={{ rotate: sunAngleDeg }}
            transition={{ type: 'spring', stiffness: 180, damping: 26, mass: 0.9 }}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
            pointerEvents="none"
          >
            <line
              x1={cx}
              y1={cy - 38}
              x2={cx}
              y2={cy - maxR + 10}
              stroke="var(--vermilion-anchor)"
              strokeWidth="1.5"
              strokeOpacity="0.72"
            />
            <polygon
              points={`${cx},${cy - maxR} ${cx - 4.5},${cy - maxR + 11} ${cx + 4.5},${cy - maxR + 11}`}
              fill="var(--vermilion-anchor)"
            />
          </m.g>

          {/* Palace Nodes Plotted on Each Corresponding Branch Ring × Azimuth */}
          {sheet.palacesByBranch.map((palace, idx) => {
            const deg = palace.branchIndex * 30;
            const r = minR + palace.branchIndex * ringStep;
            const [nx, ny] = polarFromNorthClockwise(cx, cy, r, deg);
            const hitSectorPath = buildSectorPath(cx, cy, 44, 296, deg - 15, deg + 15);
            const isSelected = palace.branchIndex === selectedBranch;
            const isTabStop = palace.branchIndex === activeRovingBranch;
            const hasSihua =
              palace.majorStars.some((s) => s.sihuaTransform) ||
              palace.minorStars.some((s) => s.sihuaTransform);

            return (
              <g
                key={`node-${palace.branchIndex}`}
                data-branch-index={palace.branchIndex}
                className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
                style={{ cursor: 'pointer' }}
                tabIndex={isTabStop ? 0 : -1}
                role="button"
                aria-pressed={isSelected}
                aria-label={`Cung ${palace.palaceName} tại ${palace.branchVi}`}
                onClick={() => onSelectBranch(palace.branchIndex)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBranch(palace.branchIndex);
                    return;
                  }
                  const total = sheet.palacesByBranch.length;
                  if (total <= 1) return;
                  let nextIdx: number | null = null;
                  if (e.key === 'ArrowRight') nextIdx = (idx + 1) % total;
                  else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + total) % total;
                  else if (e.key === 'Home') nextIdx = 0;
                  else if (e.key === 'End') nextIdx = total - 1;
                  if (nextIdx === null) return;
                  e.preventDefault();
                  const targetPalace = sheet.palacesByBranch[nextIdx];
                  if (targetPalace) {
                    onSelectBranch(targetPalace.branchIndex);
                  }
                  const nodes = e.currentTarget
                    .closest('svg')
                    ?.querySelectorAll<SVGGElement>('[role="button"]');
                  nodes?.[nextIdx]?.focus({ preventScroll: false });
                }}
              >
                <path d={hitSectorPath} fill="transparent" />
                <circle
                  cx={nx}
                  cy={ny}
                  r={isSelected ? 7.5 : 5}
                  fill={
                    palace.isMenh
                      ? 'var(--vermilion-anchor)'
                      : isSelected
                        ? 'var(--astral-gold)'
                        : 'var(--bg-surface)'
                  }
                  stroke="var(--ink-deep)"
                  strokeWidth={isSelected ? 2 : 1.4}
                />
                {hasSihua && !palace.isMenh && (
                  <circle cx={nx} cy={ny} r={2.2} fill="var(--astral-gold)" />
                )}
              </g>
            );
          })}

          {/* Geodesic Migration Azimuth Vector (if relocated >= 30 km) */}
          {showMigrationVector && migration && (
            <g pointerEvents="none">
              <line
                x1={cx}
                y1={cy}
                x2={migX}
                y2={migY}
                stroke="var(--astral-gold)"
                strokeWidth="2.4"
                markerEnd="url(#migrationArrowHead)"
              />
              <rect
                x={migX - 72}
                y={migY - 28}
                width="144"
                height="24"
                rx="3"
                fill="var(--bg-elevated)"
                stroke="var(--border-strong)"
                strokeWidth="1"
              />
              <text
                x={migX}
                y={migY - 12}
                textAnchor="middle"
                fill="var(--astral-gold-ink)"
                fontFamily="var(--font-mono)"
                fontSize="11"
                fontWeight="600"
              >
                DI CƯ {Math.round(migration.distanceMeters / 1000)}km · {migration.forwardAzimuthDeg.toFixed(1)}°
              </text>
            </g>
          )}

          {/* Vermilion Cinnabar Birth-Coordinate & True Solar Time Anchor (static crisp ring, zero infinite pulse) */}
          <g pointerEvents="none">
            <circle
              cx={anchorX}
              cy={anchorY}
              r={18}
              fill="none"
              stroke="var(--vermilion-anchor)"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <circle cx={anchorX} cy={anchorY} r={11} fill="var(--vermilion-anchor)" stroke="var(--bg-surface)" strokeWidth="2" />
            <circle cx={anchorX} cy={anchorY} r={4} fill="var(--astral-gold)" />
          </g>

          {/* Center Origin Geodesic Seal */}
          <circle cx={cx} cy={cy} r={36} fill="var(--bg-surface)" stroke="var(--ink-deep)" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={4} fill="var(--ink-deep)" />
          <text
            x={cx}
            y={cy - 12}
            textAnchor="middle"
            fill="var(--ink-deep)"
            fontFamily="var(--font-mono)"
            fontSize="11"
            fontWeight="600"
          >
            {temporal.location.lat.toFixed(1)}°N
          </text>
          <text
            x={cx}
            y={cy + 20}
            textAnchor="middle"
            fill="var(--ink-secondary)"
            fontFamily="var(--font-mono)"
            fontSize="11"
          >
            {temporal.location.lon.toFixed(1)}°E
          </text>

          {/* Corner Cartographic Telemetry Legends (fontSize >= 11, tabular-nums) */}
          <text
            x="24"
            y="34"
            fill="var(--ink-deep)"
            fontFamily="var(--font-mono)"
            fontSize="11.5"
            fontWeight="600"
            pointerEvents="none"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            GIỜ SINH THẬT TẠI NƠI SINH {temporal.trueSolarTime.formattedTime}
          </text>
          <text
            x="24"
            y="52"
            fill="var(--ink-secondary)"
            fontFamily="var(--font-mono)"
            fontSize="11"
            pointerEvents="none"
          >
            CANH GIỜ {temporal.trueSolarTime.shichenBranchVi.toUpperCase()} · {sheet.cucNameVi.toUpperCase()}
            {locationName ? ` · ${locationName.toUpperCase()}` : ''}
          </text>

          <text
            x="616"
            y="614"
            textAnchor="end"
            fill="var(--ink-secondary)"
            fontFamily="var(--font-mono)"
            fontSize="11"
            pointerEvents="none"
          >
            {showScholarlyXRay
              ? 'WGS-84 VINCENTY · NASA JPL DE440s'
              : 'BIỂU ĐỒ 12 CUNG THEO GIỜ SINH'}
          </text>
        </svg>
      </div>

      {/* Selected Palace Summary Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          paddingTop: '0.9rem',
          borderTop: '1px solid var(--border-fine)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="vm-badge vm-badge-vermilion">
              Cung {activePalace.palaceName} ({activePalace.stemVi} {activePalace.branchVi})
            </span>
            {activePalace.isThan && <span className="vm-badge vm-badge-gold">THÂN CƯ</span>}
            {activePalace.tuanTrung && <span className="tuan-triet-pill">TUẦN TRUNG</span>}
            {activePalace.trietLo && <span className="tuan-triet-pill triet">TRIỆT LỘ</span>}
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
              Đại hạn: {activePalace.daiHanStartAge}–{activePalace.daiHanEndAge} tuổi · {activePalace.trangSinhLabel}
            </span>
          </div>
          <div style={{ marginTop: '0.4rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
            <strong>Chính tinh:</strong>{' '}
            {activePalace.majorStars.length > 0
              ? activePalace.majorStars
                  .map(
                    (s) =>
                      `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` · ${s.sihuaTransform}` : ''}`,
                  )
                  .join(', ')
              : 'Vô Chính Diệu (Mượn sao xung chiếu)'}
          </div>
        </div>

        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
          Vị trí cung: {activePalace.branchIndex * 30}° ({activePalace.branchVi}) · Giờ thật:{' '}
          <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--ink-deep)', fontWeight: 600 }}>
            {temporal.trueSolarTime.formattedTime}
          </span>
        </div>
      </div>
    </div>
  );
}
