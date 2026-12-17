import { formatWestSignLabel, type WestAspect, type WestBodyPosition, type WestNatalResponse, type WestSignName } from './westTypes';

const SIGN_GLYPHS: readonly string[] = [
  '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓',
];

const SIGN_NAMES: readonly string[] = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const SIGN_NAMES_VI: readonly string[] = [
  'Bạch Dương', 'Kim Ngưu', 'Song Tử', 'Cự Giải', 'Sư Tử', 'Xử Nữ',
  'Thiên Bình', 'Bọ Cạp', 'Nhân Mã', 'Ma Kết', 'Bảo Bình', 'Song Ngư',
];

export const SIGN_LABELS_VI: Readonly<Record<WestSignName, string>> = {
  aries: 'Bạch Dương',
  taurus: 'Kim Ngưu',
  gemini: 'Song Tử',
  cancer: 'Cự Giải',
  leo: 'Sư Tử',
  virgo: 'Xử Nữ',
  libra: 'Thiên Bình',
  scorpio: 'Bọ Cạp',
  sagittarius: 'Nhân Mã',
  capricorn: 'Ma Kết',
  aquarius: 'Bảo Bình',
  pisces: 'Song Ngư',
};

const ELEMENT_FILLS: readonly string[] = [
  'rgba(240, 125, 136, 0.12)', // Fire
  'rgba(95, 209, 165, 0.11)',  // Earth
  'rgba(109, 168, 255, 0.12)', // Air
  'rgba(214, 180, 111, 0.12)', // Water
];

export const BODY_GLYPHS: Record<string, string> = {
  sun: '☉',
  moon: '☽',
  mercury: '☿',
  venus: '♀',
  mars: '♂',
  jupiter: '♃',
  saturn: '♄',
  uranus: '♅',
  neptune: '♆',
  pluto: '♇',
  chiron: '⚷',
  ceres: '⚳',
  pallas: '⚴',
  juno: '⚵',
  vesta: '⚶',
  mean_north_node: '☊',
  true_north_node: '☊',
  north_node: '☊',
  mean_lilith: '⚸',
  true_lilith: '⚸',
};

export const BODY_LABELS: Record<string, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mercury: 'Mercury',
  venus: 'Venus',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  pluto: 'Pluto',
  chiron: 'Chiron',
  ceres: 'Ceres',
  pallas: 'Pallas',
  juno: 'Juno',
  vesta: 'Vesta',
  mean_north_node: 'Mean North Node',
  true_north_node: 'True North Node',
  north_node: 'North Node',
  mean_lilith: 'Mean Lilith',
  true_lilith: 'True Lilith',
};

export const BODY_LABELS_VI: Record<string, string> = {
  sun: 'Mặt Trời',
  moon: 'Mặt Trăng',
  mercury: 'Sao Thủy',
  venus: 'Sao Kim',
  mars: 'Sao Hỏa',
  jupiter: 'Sao Mộc',
  saturn: 'Sao Thổ',
  uranus: 'Thiên Vương',
  neptune: 'Hải Vương',
  pluto: 'Diêm Vương',
  chiron: 'Chiron',
  ceres: 'Ceres',
  pallas: 'Pallas',
  juno: 'Juno',
  vesta: 'Vesta',
  mean_north_node: 'Bắc Giao Điểm (TB)',
  true_north_node: 'Bắc Giao Điểm (Thật)',
  north_node: 'Bắc Giao Điểm',
  mean_lilith: 'Lilith (TB)',
  true_lilith: 'Lilith (Thật)',
};

export const ASPECT_LABELS_VI: Record<string, string> = {
  conjunction: 'Trùng tụ',
  opposition: 'Đối xung',
  trine: 'Tam hợp',
  square: 'Vuông góc',
  sextile: 'Lục hợp',
  quincunx: 'Ngũ hợp (150°)',
  semisextile: 'Bán lục hợp',
  semisquare: 'Bán vuông góc',
  sesquiquadrate: 'Bán tam vuông',
  quintile: 'Ngũ phân (72°)',
  parallel: 'Song hành',
  contraparallel: 'Phản song hành',
};

export const HOUSE_SYSTEM_LABELS_VI: Record<string, string> = {
  placidus: 'Placidus',
  whole_sign: 'Toàn Cung (Whole Sign)',
  equal: 'Nhà Đều (Equal)',
  porphyry: 'Porphyry',
  koch: 'Koch',
  regiomontanus: 'Regiomontanus',
  campanus: 'Campanus',
  alcabitius: 'Alcabitius',
  topocentric: 'Tâm Địa Cầu (Topocentric)',
};

export function getWestBodyLabel(id: string, lang: 'en' | 'vi' = 'en'): string {
  if (lang === 'vi') return BODY_LABELS_VI[id] ?? BODY_LABELS[id] ?? id;
  return BODY_LABELS[id] ?? id;
}

export function getWestSignLabel(sign: WestSignName | string, lang: 'en' | 'vi' = 'en'): string {
  if (lang === 'vi') {
    const key = sign.toLowerCase() as WestSignName;
    return SIGN_LABELS_VI[key] ?? formatWestSignLabel(sign);
  }
  return formatWestSignLabel(sign);
}

export function getWestAspectLabel(aspect: string, lang: 'en' | 'vi' = 'en'): string {
  if (lang === 'vi') return ASPECT_LABELS_VI[aspect.toLowerCase()] ?? aspect;
  return aspect;
}

export function getWestHouseSystemLabel(system: string, lang: 'en' | 'vi' = 'en'): string {
  if (lang === 'vi') return HOUSE_SYSTEM_LABELS_VI[system.toLowerCase()] ?? system;
  return system;
}

const ASPECT_COLORS: Record<string, string> = {
  conjunction: '#d6b46f',
  trine: '#5fd1a5',
  sextile: '#6da8ff',
  square: '#f07d88',
  opposition: '#e56b70',
  quincunx: '#b997e6',
};

function norm360(d: number): number {
  const m = d % 360;
  return m < 0 ? m + 360 : m;
}

// Traditional western wheel places ASC at 9 o'clock (180° in standard SVG polar coords)
// and advances counter-clockwise as ecliptic longitude increases.
function lonToSvgAngleRad(lonDeg: number, ascDeg: number): number {
  const relDeg = norm360(lonDeg - ascDeg);
  const svgDeg = 180 - relDeg;
  return (svgDeg * Math.PI) / 180;
}

function polarToXY(cx: number, cy: number, r: number, rad: number): { x: number; y: number } {
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSector(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startLon: number,
  endLon: number,
  ascDeg: number,
): string {
  const a1 = lonToSvgAngleRad(startLon, ascDeg);
  const a2 = lonToSvgAngleRad(endLon, ascDeg);
  const p1 = polarToXY(cx, cy, rOuter, a1);
  const p2 = polarToXY(cx, cy, rOuter, a2);
  const p3 = polarToXY(cx, cy, rInner, a2);
  const p4 = polarToXY(cx, cy, rInner, a1);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 0 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 0 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function spreadBodyDisplayAngles(
  bodies: readonly WestBodyPosition[],
  minSepDeg = 10.2,
): Map<string, number> {
  const map = new Map<string, number>();
  if (bodies.length === 0) return map;
  if (bodies.length === 1) {
    map.set(bodies[0]!.id, norm360(bodies[0]!.longitudeDeg));
    return map;
  }

  const sorted = [...bodies]
    .map((b) => ({ id: b.id, lon: norm360(b.longitudeDeg) }))
    .sort((a, b) => a.lon - b.lon);

  // Cut the circle at its largest natural gap so dense stelliums never wrap across 0°/360°
  let maxGap = -1;
  let cutIdx = sorted.length - 1;
  for (let i = 0; i < sorted.length; i += 1) {
    const curr = sorted[i]!.lon;
    const next = sorted[(i + 1) % sorted.length]!.lon;
    const gap = i === sorted.length - 1 ? 360 - curr + next : next - curr;
    if (gap > maxGap) {
      maxGap = gap;
      cutIdx = i;
    }
  }

  const startIdx = (cutIdx + 1) % sorted.length;
  const baseLon = sorted[startIdx]!.lon;
  const linear = Array.from({ length: sorted.length }, (_, k) => {
    const item = sorted[(startIdx + k) % sorted.length]!;
    return { id: item.id, orig: norm360(item.lon - baseLon) };
  });

  // Exact isotonic cluster relaxation: guarantees every adjacent pair has >= minSepDeg separation
  const clusters: Array<{ ids: string[]; sumOrig: number; count: number; start: number }> = [];
  for (const item of linear) {
    clusters.push({ ids: [item.id], sumOrig: item.orig, count: 1, start: item.orig });
    while (clusters.length >= 2) {
      const right = clusters[clusters.length - 1]!;
      const left = clusters[clusters.length - 2]!;
      const leftEnd = left.start + (left.count - 1) * minSepDeg;
      if (leftEnd + minSepDeg <= right.start + 1e-6) break;
      clusters.pop();
      left.ids.push(...right.ids);
      left.sumOrig += right.sumOrig;
      left.count += right.count;
      const meanOrig = left.sumOrig / left.count;
      left.start = meanOrig - ((left.count - 1) * minSepDeg) / 2;
    }
  }

  for (const cluster of clusters) {
    for (let k = 0; k < cluster.ids.length; k += 1) {
      map.set(cluster.ids[k]!, norm360(baseLon + cluster.start + k * minSepDeg));
    }
  }
  return map;
}

export interface NatalWheelSvgProps {
  chart: WestNatalResponse;
  outerBodies?: readonly WestBodyPosition[];
  outerLabel?: string;
  selectedBodyId: string | null;
  onSelectBody: (bodyId: string | null) => void;
  lang?: 'en' | 'vi';
}

export function NatalWheelSvg({
  chart,
  outerBodies,
  outerLabel,
  selectedBodyId,
  onSelectBody,
  lang = 'en',
}: NatalWheelSvgProps) {
  const cx = 320;
  const cy = 320;
  const rZodiacOuter = outerBodies ? 242 : 278;
  const rZodiacInner = outerBodies ? 210 : 242;
  const rHouseLabel = outerBodies ? 192 : 220;
  const rPlanet = outerBodies ? 162 : 186;
  const rAspect = outerBodies ? 122 : 136;
  const rOuterRing = 270;
  const rAngleTickStart = outerBodies ? rOuterRing + 14 : rZodiacOuter;
  const rAngleTickEnd = rAngleTickStart + (outerBodies ? 8 : 12);
  const rAngleLabel = outerBodies ? rOuterRing + 33 : rZodiacOuter + 24;

  const asc = chart.angles.ascDeg;
  const displayAngles = spreadBodyDisplayAngles(chart.bodies, outerBodies ? 12 : 11);
  const outerDisplayAngles = outerBodies ? spreadBodyDisplayAngles(outerBodies, 9.5) : null;

  const bodyById = new Map(chart.bodies.map((b) => [b.id, b]));
  const visibleAspects: WestAspect[] = chart.aspects.filter((asp) => {
    if (selectedBodyId) {
      return asp.bodyA === selectedBodyId || asp.bodyB === selectedBodyId;
    }
    return asp.aspect !== 'quincunx' && asp.orbDeg <= 6.5;
  });

  const wheelAriaLabel =
    lang === 'vi'
      ? `Vòng tròn bản đồ sao Tây phương, hoàng đạo ${chart.zodiac === 'tropical' ? 'Chí tuyến' : 'Hằng tinh'}, hệ nhà ${getWestHouseSystemLabel(chart.houses.effectiveSystem, 'vi')}`
      : `Western natal astrolabe wheel, ${chart.zodiac} zodiac, ${chart.houses.effectiveSystem} houses`;

  return (
    <svg
      viewBox="0 0 640 640"
      role="group"
      data-testid="west-natal-wheel-svg"
      aria-label={wheelAriaLabel}
      className="west-wheel-svg"
    >
      {/* Subtle Astrolabe Background Halo */}
      <circle cx={cx} cy={cy} r={rZodiacOuter + 8} fill="none" stroke="var(--west-border)" strokeWidth="1" strokeDasharray="2 5" />

      {/* 12 Zodiac Sectors */}
      {SIGN_GLYPHS.map((glyph, idx) => {
        const startLon = idx * 30;
        const endLon = startLon + 30;
        const midLon = startLon + 15;
        const midPt = polarToXY(cx, cy, (rZodiacOuter + rZodiacInner) / 2, lonToSvgAngleRad(midLon, asc));
        return (
          <g key={SIGN_NAMES[idx]}>
            <path
              d={describeArcSector(cx, cy, rZodiacOuter, rZodiacInner, startLon, endLon, asc)}
              fill={ELEMENT_FILLS[idx % 4]}
              stroke="var(--west-border)"
              strokeWidth="1"
            />
            <text
              x={midPt.x}
              y={midPt.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--west-gold-ink)"
              fontSize="16"
              fontWeight="600"
            >
              <title>{lang === 'vi' ? SIGN_NAMES_VI[idx] : SIGN_NAMES[idx]}</title>
              {glyph}
            </text>
          </g>
        );
      })}

      {/* Degree ticks every 10° */}
      {Array.from({ length: 36 }, (_, idx) => {
        const deg = idx * 10;
        const isSignEdge = deg % 30 === 0;
        const rad = lonToSvgAngleRad(deg, asc);
        const pOuter = polarToXY(cx, cy, rZodiacInner, rad);
        const pInner = polarToXY(cx, cy, rZodiacInner - (isSignEdge ? 8 : 4), rad);
        return (
          <line
            key={deg}
            x1={pOuter.x}
            y1={pOuter.y}
            x2={pInner.x}
            y2={pInner.y}
            stroke="var(--west-border-strong)"
            strokeWidth={isSignEdge ? 1.2 : 0.7}
          />
        );
      })}

      {/* House Cusp Spokes & Labels */}
      <circle cx={cx} cy={cy} r={rZodiacInner} fill="none" stroke="var(--west-border-strong)" strokeWidth="1.2" />
      <circle cx={cx} cy={cy} r={rAspect} fill="var(--west-bg-recessed)" fillOpacity="0.65" stroke="var(--west-border)" strokeWidth="1" />

      {chart.houses.cuspsDeg.map((cuspLon, idx) => {
        const nextCusp = chart.houses.cuspsDeg[(idx + 1) % 12]!;
        const isAngular = idx === 0 || idx === 3 || idx === 6 || idx === 9;
        const rad = lonToSvgAngleRad(cuspLon, asc);
        const pOut = polarToXY(cx, cy, rZodiacInner, rad);
        const pIn = polarToXY(cx, cy, rAspect, rad);

        const span = norm360(nextCusp - cuspLon);
        const midLon = norm360(cuspLon + span / 2);
        const labelPt = polarToXY(cx, cy, rHouseLabel, lonToSvgAngleRad(midLon, asc));

        return (
          <g key={`house-${idx + 1}`}>
            <line
              x1={pOut.x}
              y1={pOut.y}
              x2={pIn.x}
              y2={pIn.y}
              stroke={isAngular ? 'var(--west-gold)' : 'var(--west-border)'}
              strokeWidth={isAngular ? 1.8 : 0.9}
              strokeDasharray={isAngular ? undefined : '3 3'}
            />
            <text
              x={labelPt.x}
              y={labelPt.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--west-ink-muted)"
              fontSize="11"
              fontFamily="var(--west-font-mono)"
            >
              {idx + 1}
            </text>
          </g>
        );
      })}

      {/* ASC / DESC / MC / IC Markers */}
      {[
        { label: 'ASC', lon: chart.angles.ascDeg },
        { label: 'DSC', lon: chart.angles.descDeg },
        { label: 'MC', lon: chart.angles.mcDeg },
        { label: 'IC', lon: chart.angles.icDeg },
      ].map((angle) => {
        const rad = lonToSvgAngleRad(angle.lon, asc);
        const pTick1 = polarToXY(cx, cy, rAngleTickStart, rad);
        const pTick2 = polarToXY(cx, cy, rAngleTickEnd, rad);
        const pLbl = polarToXY(cx, cy, rAngleLabel, rad);
        return (
          <g key={angle.label}>
            <line x1={pTick1.x} y1={pTick1.y} x2={pTick2.x} y2={pTick2.y} stroke="var(--west-gold)" strokeWidth="2" />
            <text
              x={pLbl.x}
              y={pLbl.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--west-gold-ink)"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="var(--west-font-mono)"
            >
              {angle.label}
            </text>
          </g>
        );
      })}

      {/* Aspect Chords */}
      {visibleAspects.map((asp, i) => {
        const bA = bodyById.get(asp.bodyA as WestBodyPosition['id']);
        const bB = bodyById.get(asp.bodyB as WestBodyPosition['id']);
        if (!bA || !bB) return null;
        const pA = polarToXY(cx, cy, rAspect - 4, lonToSvgAngleRad(bA.longitudeDeg, asc));
        const pB = polarToXY(cx, cy, rAspect - 4, lonToSvgAngleRad(bB.longitudeDeg, asc));
        const color = ASPECT_COLORS[asp.aspect] ?? '#d6b46f';
        return (
          <line
            key={`${asp.bodyA}-${asp.bodyB}-${i}`}
            x1={pA.x}
            y1={pA.y}
            x2={pB.x}
            y2={pB.y}
            stroke={color}
            strokeOpacity={selectedBodyId ? 0.92 : 0.52}
            strokeWidth={selectedBodyId ? 1.8 : 1.15}
            strokeDasharray={asp.outOfSign || !asp.applying ? '4 3' : undefined}
          >
            <title>
              {lang === 'vi'
                ? `${getWestBodyLabel(asp.bodyA, 'vi')} ${getWestAspectLabel(asp.aspect, 'vi')} ${getWestBodyLabel(asp.bodyB, 'vi')} (sai số ${asp.orbDeg}°)`
                : `${BODY_LABELS[asp.bodyA] ?? asp.bodyA} ${asp.aspect} ${BODY_LABELS[asp.bodyB] ?? asp.bodyB} (orb ${asp.orbDeg}°)`}
            </title>
          </line>
        );
      })}

      {/* Center Astrolabe Medallion */}
      <circle cx={cx} cy={cy} r="28" fill="var(--west-bg-elevated)" stroke="var(--west-border-strong)" strokeWidth="1" />
      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--west-gold-ink)"
        fontSize="10"
        fontWeight="700"
        fontFamily="var(--west-font-mono)"
      >
        {lang === 'vi' ? (chart.sect === 'day' ? 'NGÀY' : 'ĐÊM') : chart.sect.toUpperCase()}
      </text>
      <text
        x={cx}
        y={cy + 10}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--west-ink-muted)"
        fontSize={lang === 'vi' ? '7.5' : '8.5'}
        fontFamily="var(--west-font-mono)"
      >
        {lang === 'vi'
          ? chart.zodiac === 'tropical'
            ? 'CHÍ TUYẾN'
            : 'HẰNG TINH'
          : chart.zodiac === 'tropical'
            ? 'TROP'
            : 'SIDR'}
      </text>

      {/* Natal Planet Markers */}
      {chart.bodies.map((body) => {
        const trueRad = lonToSvgAngleRad(body.longitudeDeg, asc);
        const dispLon = displayAngles.get(body.id) ?? body.longitudeDeg;
        const dispRad = lonToSvgAngleRad(dispLon, asc);
        const pTick = polarToXY(cx, cy, rZodiacInner - 1, trueRad);
        const pNode = polarToXY(cx, cy, rPlanet, dispRad);
        const isSelected = selectedBodyId === body.id;

        return (
          <g
            key={body.id}
            role="button"
            tabIndex={0}
            aria-label={
              lang === 'vi'
                ? `${getWestBodyLabel(body.id, 'vi')}${body.isRetrograde ? ' R (Nghịch hành)' : ''} tại ${body.degreeInSign.toFixed(1)}° ${getWestSignLabel(body.sign, 'vi')}, Nhà ${body.house}`
                : `${BODY_LABELS[body.id] ?? body.id}${body.isRetrograde ? ' R (Retrograde)' : ''} at ${body.degreeInSign.toFixed(1)}° ${formatWestSignLabel(body.sign)}, House ${body.house}`
            }
            onClick={() => onSelectBody(isSelected ? null : body.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectBody(isSelected ? null : body.id);
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <line
              x1={pTick.x}
              y1={pTick.y}
              x2={pNode.x}
              y2={pNode.y}
              stroke={isSelected ? 'var(--west-gold)' : 'var(--west-border)'}
              strokeWidth={isSelected ? 1.5 : 0.7}
            />
            <circle
              cx={pNode.x}
              cy={pNode.y}
              r={isSelected ? 15 : 13}
              fill={isSelected ? 'var(--west-gold-soft)' : 'var(--west-bg-elevated)'}
              stroke={isSelected ? 'var(--west-gold)' : 'var(--west-border-strong)'}
              strokeWidth={isSelected ? 2 : 1.1}
            />
            <text
              x={pNode.x}
              y={pNode.y + 0.5}
              textAnchor="middle"
              dominantBaseline="central"
              fill={body.isRetrograde ? 'var(--west-rose)' : 'var(--west-ink)'}
              fontSize="13.5"
              fontWeight="600"
              aria-hidden="true"
            >
              {BODY_GLYPHS[body.id] ?? '•'}
            </text>
            {body.isRetrograde && (
              <text
                x={pNode.x + 11}
                y={pNode.y - 9}
                fill="var(--west-rose)"
                fontSize="8"
                fontWeight="700"
                fontFamily="var(--west-font-mono)"
                aria-hidden="true"
              >
                R
              </text>
            )}
          </g>
        );
      })}

      {/* Optional Outer Transit / Synastry Ring */}
      {outerBodies && outerDisplayAngles && (
        <g aria-label={outerLabel ?? (lang === 'vi' ? 'Vòng ngoài' : 'Outer wheel ring')}>
          <circle
            cx={cx}
            cy={cy}
            r={rOuterRing}
            fill="none"
            stroke="var(--west-azure)"
            strokeOpacity="0.4"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          {outerBodies.map((body) => {
            const dispLon = outerDisplayAngles.get(body.id) ?? body.longitudeDeg;
            const pNode = polarToXY(cx, cy, rOuterRing, lonToSvgAngleRad(dispLon, asc));
            return (
              <g key={`outer-${body.id}`}>
                <circle
                  cx={pNode.x}
                  cy={pNode.y}
                  r="11"
                  fill="var(--west-bg-elevated)"
                  stroke="var(--west-azure)"
                  strokeWidth="1.2"
                />
                <text
                  x={pNode.x}
                  y={pNode.y + 0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--west-azure)"
                  fontSize="11.5"
                >
                  <title>{`${outerLabel ?? (lang === 'vi' ? 'Ngoài' : 'Outer')} ${getWestBodyLabel(body.id, lang)}: ${body.degreeInSign.toFixed(1)}° ${getWestSignLabel(body.sign, lang)}`}</title>
                  {BODY_GLYPHS[body.id] ?? '•'}
                </text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}
