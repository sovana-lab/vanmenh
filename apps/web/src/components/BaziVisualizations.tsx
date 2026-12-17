import type { FiveElementVi, WebBaziViewModel } from '../types/viewModels';

export const STEM_HANZI: Readonly<Record<string, string>> = {
  Giáp: '甲',
  Ất: '乙',
  Bính: '丙',
  Đinh: '丁',
  Mậu: '戊',
  Kỷ: '己',
  Canh: '庚',
  Tân: '辛',
  Nhâm: '壬',
  Quý: '癸',
};

export const BRANCH_HANZI: Readonly<Record<string, string>> = {
  Tý: '子',
  Sửu: '丑',
  Dần: '寅',
  Mão: '卯',
  Thìn: '辰',
  Tỵ: '巳',
  Ngọ: '午',
  Mùi: '未',
  Thân: '申',
  Dậu: '酉',
  Tuất: '戌',
  Hợi: '亥',
};

export const ELEMENT_VISUAL_META: Readonly<
  Record<
    FiveElementVi,
    {
      hanzi: string;
      color: string;
      softBg: string;
      roleHint: string;
    }
  >
> = {
  Mộc: {
    hanzi: '木',
    color: 'var(--elem-moc)',
    softBg: 'var(--elem-moc-bg)',
    roleHint: 'Sinh trưởng · Học thuật',
  },
  Hỏa: {
    hanzi: '火',
    color: 'var(--elem-hoa)',
    softBg: 'var(--elem-hoa-bg)',
    roleHint: 'Nhiệt huyết · Danh tiếng',
  },
  Thổ: {
    hanzi: '土',
    color: 'var(--elem-tho)',
    softBg: 'var(--elem-tho-bg)',
    roleHint: 'Ổn định · Nền tảng',
  },
  Kim: {
    hanzi: '金',
    color: 'var(--elem-kim)',
    softBg: 'var(--elem-kim-bg)',
    roleHint: 'Kỷ luật · Quyết đoán',
  },
  Thủy: {
    hanzi: '水',
    color: 'var(--elem-thuy)',
    softBg: 'var(--elem-thuy-bg)',
    roleHint: 'Trí tuệ · Lưu thông',
  },
};

const PENTAGON_ORDER: readonly FiveElementVi[] = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];

const SHORT_ELEMENT_HINT: Readonly<Record<FiveElementVi, string>> = {
  Mộc: 'Sinh trưởng',
  Hỏa: 'Nhiệt huyết',
  Thổ: 'Ổn định',
  Kim: 'Kỷ luật',
  Thủy: 'Trí tuệ',
};

const PENTAGON_COORDS: ReadonlyArray<{
  el: FiveElementVi;
  x: number;
  y: number;
  lx: number;
  ly: number;
  anchor: 'middle' | 'start' | 'end';
  badgeDx: number;
  badgeDy: number;
}> = [
  { el: 'Mộc', x: 170, y: 88, lx: 170, ly: 18, anchor: 'middle', badgeDx: 0.78, badgeDy: 0.62 },
  { el: 'Hỏa', x: 252, y: 152, lx: 278, ly: 84, anchor: 'middle', badgeDx: 0.82, badgeDy: 0.58 },
  { el: 'Thổ', x: 221, y: 244, lx: 244, ly: 300, anchor: 'middle', badgeDx: 0.82, badgeDy: 0.52 },
  { el: 'Kim', x: 119, y: 244, lx: 96, ly: 300, anchor: 'middle', badgeDx: -0.82, badgeDy: 0.52 },
  { el: 'Thủy', x: 88, y: 152, lx: 62, ly: 84, anchor: 'middle', badgeDx: -0.82, badgeDy: 0.58 },
];

// Generating cycle (Sinh): 0->1->2->3->4->0
const SINH_EDGES: ReadonlyArray<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 0],
];

// Controlling cycle (Khắc): 0->2->4->1->3->0
const KHAC_EDGES: ReadonlyArray<[number, number]> = [
  [0, 2],
  [2, 4],
  [4, 1],
  [1, 3],
  [3, 0],
];

function computeElementCounts(
  bazi: WebBaziViewModel,
  isInvariantOnly: boolean,
): Record<FiveElementVi, { count: number; pct: number }> {
  const weights: Record<FiveElementVi, number> = {
    Mộc: 0,
    Hỏa: 0,
    Thổ: 0,
    Kim: 0,
    Thủy: 0,
  };
  const visiblePillars = isInvariantOnly ? bazi.pillars.slice(0, 3) : bazi.pillars;
  for (const p of visiblePillars) {
    if (p.stemElement !== '—') weights[p.stemElement] += 1;
    if (p.branchElement !== '—') weights[p.branchElement] += 1;
    for (const hs of p.hiddenStems) {
      weights[hs.elementVi] += (hs.weightPct / 100) * 0.6;
    }
  }
  const total = Math.max(
    0.001,
    PENTAGON_ORDER.reduce((acc, el) => acc + weights[el], 0),
  );
  const counts: Record<FiveElementVi, number> = { Mộc: 0, Hỏa: 0, Thổ: 0, Kim: 0, Thủy: 0 };
  for (const p of visiblePillars) {
    if (p.stemElement !== '—') counts[p.stemElement] += 1;
    if (p.branchElement !== '—') counts[p.branchElement] += 1;
  }
  return {
    Mộc: { count: counts.Mộc, pct: Math.round((weights.Mộc / total) * 100) },
    Hỏa: { count: counts.Hỏa, pct: Math.round((weights.Hỏa / total) * 100) },
    Thổ: { count: counts.Thổ, pct: Math.round((weights.Thổ / total) * 100) },
    Kim: { count: counts.Kim, pct: Math.round((weights.Kim / total) * 100) },
    Thủy: { count: counts.Thủy, pct: Math.round((weights.Thủy / total) * 100) },
  };
}

function shortenSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  trimStart: number,
  trimEnd: number,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x1: x1 + (dx / len) * trimStart,
    y1: y1 + (dy / len) * trimStart,
    x2: x2 - (dx / len) * trimEnd,
    y2: y2 - (dy / len) * trimEnd,
  };
}

function polarOnGauge(cx: number, cy: number, r: number, pct: number) {
  const angleRad = Math.PI * (1 - pct / 100);
  return {
    angleRad,
    x: cx + r * Math.cos(angleRad),
    y: cy - r * Math.sin(angleRad),
  };
}

export function DayMasterStrengthGaugeSvg({
  scoreBps,
  strengthClass,
  strengthLabelVi,
  dayMasterStemVi,
  dayMasterElement,
}: {
  scoreBps: number;
  strengthClass: WebBaziViewModel['strengthClass'];
  strengthLabelVi: string;
  dayMasterStemVi: string;
  dayMasterElement: FiveElementVi;
}) {
  const pct = Math.min(100, Math.max(0, scoreBps / 100));
  const cx = 130;
  const cy = 118;
  const r = 82;
  const startX = cx - r;
  const endX = cx + r;
  const p44 = polarOnGauge(cx, cy, r, 44);
  const p52 = polarOnGauge(cx, cy, r, 52);
  const current = polarOnGauge(cx, cy, r, pct);
  const innerTickX = cx + (r - 12) * Math.cos(current.angleRad);
  const innerTickY = cy - (r - 12) * Math.sin(current.angleRad);
  const outerTickX = cx + (r + 8) * Math.cos(current.angleRad);
  const outerTickY = cy - (r + 8) * Math.sin(current.angleRad);
  const accent =
    strengthClass === 'THAN_VUONG'
      ? 'var(--vermilion-ink)'
      : strengthClass === 'THAN_NHUOC'
        ? 'var(--astral-gold-ink)'
        : 'var(--jade-ink)';
  const fillPath = `M ${startX} ${cy} A ${r} ${r} 0 0 1 ${current.x.toFixed(1)} ${current.y.toFixed(1)}`;
  const weakArcPath = `M ${startX} ${cy} A ${r} ${r} 0 0 1 ${p44.x.toFixed(1)} ${p44.y.toFixed(1)}`;
  const balancedArcPath = `M ${p44.x.toFixed(1)} ${p44.y.toFixed(1)} A ${r} ${r} 0 0 1 ${p52.x.toFixed(1)} ${p52.y.toFixed(1)}`;
  const strongArcPath = `M ${p52.x.toFixed(1)} ${p52.y.toFixed(1)} A ${r} ${r} 0 0 1 ${endX} ${cy}`;

  return (
    <div
      data-testid="bazi-strength-gauge"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.85rem 0.9rem',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--hairline-subtle)',
        background: 'var(--bg-canvas)',
      }}
    >
      <div
        className="mono text-[13px]"
        style={{
          fontSize: '0.8125rem',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--ink-secondary)',
          marginBottom: '0.25rem',
          textAlign: 'center',
        }}
      >
        Vượng Suy Nhật Chủ · {dayMasterStemVi} ({dayMasterElement})
      </div>
      <svg
        viewBox="0 0 260 148"
        width="100%"
        style={{ maxWidth: '260px', height: 'auto', display: 'block' }}
        role="img"
        aria-label={`Biểu đồ vượng suy Nhật Chủ ${dayMasterStemVi} đạt ${pct.toFixed(1)}%, phân loại ${strengthLabelVi}`}
      >
        {/* Recessed base track + hairline rim (semantic dual-theme) */}
        <path
          d={`M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`}
          fill="none"
          stroke="var(--bg-recessed)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={`M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`}
          fill="none"
          stroke="var(--hairline-rule)"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* Semantic zone washes: Weak (0-44%), Balanced (44-52%), Strong (52-100%) */}
        <path
          data-gauge-zone="weak"
          d={weakArcPath}
          fill="none"
          stroke="var(--astral-gold-soft)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          data-gauge-zone="balanced"
          d={balancedArcPath}
          fill="none"
          stroke="var(--jade-soft)"
          strokeWidth="12"
        />
        <path
          data-gauge-zone="strong"
          d={strongArcPath}
          fill="none"
          stroke="var(--vermilion-soft)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Active progress fill arc + clean rim indicator (never overlaps center text) */}
        <path
          d={fillPath}
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.9"
        />
        <line
          x1={innerTickX}
          y1={innerTickY}
          x2={outerTickX}
          y2={outerTickY}
          stroke="var(--ink-deep)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx={current.x} cy={current.y} r="5.5" fill="var(--bg-surface)" stroke={accent} strokeWidth="2.6" />

        {/* Unobstructed center readout */}
        <text
          x={cx}
          y={88}
          textAnchor="middle"
          fontSize="24"
          fontWeight="700"
          fill="var(--ink-deep)"
          fontFamily="var(--font-display)"
        >
          {pct.toFixed(1)}%
        </text>
        <text
          x={cx}
          y={110}
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="700"
          fill={accent}
        >
          {strengthLabelVi}
        </text>
        <text x="24" y="139" textAnchor="start" fontSize="14.5" fill="var(--ink-secondary)">
          Nhược
        </text>
        <text x={cx} y="18" textAnchor="middle" fontSize="14.5" fill="var(--ink-secondary)">
          Trung Hòa
        </text>
        <text x="236" y="139" textAnchor="end" fontSize="14.5" fill="var(--ink-secondary)">
          Vượng
        </text>
      </svg>
    </div>
  );
}

export function FiveElementsPentagonSvg({
  bazi,
  isInvariantOnly = false,
}: {
  bazi: WebBaziViewModel;
  isInvariantOnly?: boolean;
}) {
  const stats = computeElementCounts(bazi, isInvariantOnly);
  const dungThan = !isInvariantOnly
    ? (bazi.dungThanSynthesis?.dungThanElementVi ?? bazi.phuUcDungThan?.dungThanElementVi ?? '')
    : '';
  const hyThan = !isInvariantOnly
    ? (bazi.dungThanSynthesis?.hyThanElementVi ?? bazi.phuUcDungThan?.hyThanElementVi ?? '')
    : '';
  const kyThanSet = new Set(
    !isInvariantOnly
      ? (bazi.dungThanSynthesis?.kyThanElementsVi ?? bazi.phuUcDungThan?.kyThanElementsVi ?? [])
      : [],
  );

  return (
    <div
      data-testid="bazi-five-elements-pentagon"
      style={{
        padding: '0.85rem 0.75rem',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--hairline-subtle)',
        background: 'var(--bg-canvas)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.35rem',
        }}
      >
        <span
          className="mono text-[13px]"
          style={{
            fontSize: '0.8125rem',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--ink-secondary)',
          }}
        >
          Ngũ Hành Sinh Khắc {isInvariantOnly ? '(3 trụ theo ngày)' : '· 8 Chữ & Dụng Thần'}
        </span>
        <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
          Nét liền: Tương Sinh · Nét đứt: Tương Khắc
        </span>
      </div>

      <svg
        viewBox="0 0 340 328"
        width="100%"
        style={{ maxWidth: '360px', height: 'auto', display: 'block', margin: '0 auto' }}
        role="img"
        aria-label="Đồ thị ngũ giác Ngũ Hành Tương Sinh và Tương Khắc kèm Dụng Thần"
      >
        <defs>
          <marker
            id="vm-sinh-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--ink-secondary)" />
          </marker>
          <marker
            id="vm-khac-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--ink-muted)" />
          </marker>
        </defs>

        {/* Inner dashed Khắc star */}
        {KHAC_EDGES.map(([i, j]) => {
          const a = PENTAGON_COORDS[i]!;
          const b = PENTAGON_COORDS[j]!;
          const seg = shortenSegment(a.x, a.y, b.x, b.y, 33, 33);
          return (
            <line
              key={`khac-${i}-${j}`}
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke="var(--hairline-rule)"
              strokeWidth="1.25"
              strokeDasharray="4 4"
              opacity="0.78"
              markerEnd="url(#vm-khac-arrow)"
            />
          );
        })}

        {/* Outer solid Sinh pentagon */}
        {SINH_EDGES.map(([i, j]) => {
          const a = PENTAGON_COORDS[i]!;
          const b = PENTAGON_COORDS[j]!;
          const seg = shortenSegment(a.x, a.y, b.x, b.y, 34, 36);
          return (
            <line
              key={`sinh-${i}-${j}`}
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke="var(--ink-secondary)"
              strokeWidth="1.6"
              opacity="0.78"
              markerEnd="url(#vm-sinh-arrow)"
            />
          );
        })}

        {/* 5 Element Nodes */}
        {PENTAGON_COORDS.map((node) => {
          const meta = ELEMENT_VISUAL_META[node.el];
          const st = stats[node.el];
          const isDayMaster = bazi.dayMasterElement === node.el;
          const isDungThan = dungThan === node.el;
          const isHyThan = hyThan === node.el;
          const isKyThan = kyThanSet.has(node.el);
          const radius = 25 + Math.min(5, Math.round(st.pct * 0.12));
          const badgeCx = node.x + radius * node.badgeDx;
          const badgeCy = node.y + radius * node.badgeDy;

          return (
            <g key={node.el}>
              {isDungThan && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + 6}
                  fill="none"
                  stroke="var(--jade-ink)"
                  strokeWidth="2.2"
                  strokeDasharray="3 2"
                />
              )}
              {isDayMaster && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + 3.5}
                  fill="none"
                  stroke="var(--astral-gold)"
                  strokeWidth="2"
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={radius}
                fill={st.count === 0 ? 'var(--bg-recessed)' : meta.softBg}
                stroke={isKyThan ? 'var(--vermilion-ink)' : meta.color}
                strokeWidth={isDungThan || isDayMaster ? '2.4' : '1.8'}
                strokeDasharray={st.count === 0 ? '4 3' : undefined}
              />
              <text
                x={node.x}
                y={node.y - 7}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="19"
                fontWeight="700"
                fill={meta.color}
                fontFamily="var(--font-display)"
              >
                {meta.hanzi}
              </text>
              <text
                x={node.x}
                y={node.y + 13}
                textAnchor="middle"
                fontSize="15.5"
                fontWeight="700"
                fill="var(--ink-deep)"
              >
                {st.pct}%
              </text>

              {/* Count pill */}
              <circle
                cx={badgeCx}
                cy={badgeCy}
                r="11.5"
                fill={st.count === 0 ? 'var(--bg-recessed)' : meta.color}
                stroke="var(--bg-canvas)"
                strokeWidth="1.5"
              />
              <text
                x={badgeCx}
                y={badgeCy + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="15.5"
                fontWeight="700"
                fill={st.count === 0 ? 'var(--ink-muted)' : 'var(--bg-canvas)'}
              >
                {st.count}
              </text>

              {/* External label & role tag (>= 13px effective rendered legibility at mobile 288px & desktop) */}
              <text
                x={node.lx}
                y={node.ly}
                textAnchor={node.anchor}
                fontSize="15.5"
                fontWeight="700"
                fill={meta.color}
              >
                {node.el}
                {isDayMaster ? ' · Bạn' : ''}
              </text>
              <text
                x={node.lx}
                y={node.ly + 18}
                textAnchor={node.anchor}
                fontSize="15.5"
                fontWeight={isDungThan || isHyThan || isKyThan ? '700' : '500'}
                fill={
                  isDungThan
                    ? 'var(--jade-ink)'
                    : isKyThan
                      ? 'var(--vermilion-ink)'
                      : isHyThan
                        ? 'var(--astral-gold-ink)'
                        : 'var(--ink-secondary)'
                }
              >
                {isDungThan
                  ? '✦ Dụng Thần'
                  : isHyThan
                    ? 'Hỷ Thần'
                    : isKyThan
                      ? 'Kỵ Thần'
                      : SHORT_ELEMENT_HINT[node.el]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
