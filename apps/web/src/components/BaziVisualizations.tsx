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

const PENTAGON_COORDS: ReadonlyArray<{ el: FiveElementVi; x: number; y: number; lx: number; ly: number; anchor: 'middle' | 'start' | 'end' }> = [
  { el: 'Mộc', x: 210, y: 66, lx: 210, ly: -6, anchor: 'middle' },
  { el: 'Hỏa', x: 344, y: 158, lx: 384, ly: 152, anchor: 'start' },
  { el: 'Thổ', x: 292, y: 304, lx: 334, ly: 318, anchor: 'start' },
  { el: 'Kim', x: 128, y: 304, lx: 86, ly: 318, anchor: 'end' },
  { el: 'Thủy', x: 76, y: 158, lx: 36, ly: 152, anchor: 'end' },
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
  const angleRad = Math.PI * (1 - pct / 100);
  const cx = 130;
  const cy = 112;
  const r = 84;
  const px = cx + r * Math.cos(angleRad);
  const py = cy - r * Math.sin(angleRad);
  const innerTickX = cx + (r - 12) * Math.cos(angleRad);
  const innerTickY = cy - (r - 12) * Math.sin(angleRad);
  const outerTickX = cx + (r + 8) * Math.cos(angleRad);
  const outerTickY = cy - (r + 8) * Math.sin(angleRad);
  const accent =
    strengthClass === 'THAN_VUONG'
      ? 'var(--vermilion-ink)'
      : strengthClass === 'THAN_NHUOC'
        ? 'var(--astral-gold-ink)'
        : 'var(--jade-ink)';
  const largeArc = 0;
  const fillPath = `M 46 112 A 84 84 0 ${largeArc} 1 ${px.toFixed(1)} ${py.toFixed(1)}`;

  return (
    <div
      data-testid="bazi-strength-gauge"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.85rem 1rem',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-fine)',
        background: 'var(--bg-canvas)',
      }}
    >
      <div
        className="mono"
        style={{
          fontSize: '0.6875rem',
          fontWeight: 700,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'var(--ink-muted)',
          marginBottom: '0.2rem',
        }}
      >
        Vượng Suy Nhật Chủ · {dayMasterStemVi} ({dayMasterElement})
      </div>
      <svg
        viewBox="0 0 260 132"
        width="100%"
        style={{ maxWidth: '250px', display: 'block' }}
        role="img"
        aria-label={`Biểu đồ vượng suy Nhật Chủ ${dayMasterStemVi} đạt ${pct.toFixed(1)}%, phân loại ${strengthLabelVi}`}
      >
        {/* Background track zones: Weak (0-44%), Balanced (44-52%), Strong (52-100%) */}
        <path
          d="M 46 112 A 84 84 0 0 1 214 112"
          fill="none"
          stroke="var(--border-fine)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Weak zone highlight */}
        <path
          d="M 46 112 A 84 84 0 0 1 114.3 29.5"
          fill="none"
          stroke="rgba(154, 107, 32, 0.34)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Balanced zone */}
        <path
          d="M 114.3 29.5 A 84 84 0 0 1 135.3 28.2"
          fill="none"
          stroke="rgba(46, 111, 64, 0.5)"
          strokeWidth="12"
        />
        {/* Strong zone */}
        <path
          d="M 135.3 28.2 A 84 84 0 0 1 214 112"
          fill="none"
          stroke="rgba(181, 43, 30, 0.32)"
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
          opacity="0.88"
        />
        <line
          x1={innerTickX}
          y1={innerTickY}
          x2={outerTickX}
          y2={outerTickY}
          stroke="var(--ink-deep)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={px} cy={py} r="5.5" fill="var(--bg-surface)" stroke={accent} strokeWidth="2.8" />

        {/* Unobstructed center readout */}
        <text
          x={cx}
          y={84}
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
          y={104}
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="700"
          fill={accent}
        >
          {strengthLabelVi}
        </text>
        <text x="36" y="126" textAnchor="start" fontSize="9.5" fill="var(--ink-muted)">
          Nhược
        </text>
        <text x={cx} y="16" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
          Trung Hòa
        </text>
        <text x="224" y="126" textAnchor="end" fontSize="9.5" fill="var(--ink-muted)">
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
        padding: '0.85rem 1rem',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-fine)',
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
          className="mono"
          style={{
            fontSize: '0.6875rem',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--ink-muted)',
          }}
        >
          Ngũ Hành Sinh Khắc {isInvariantOnly ? '(3 trụ theo ngày)' : '· 8 Chữ & Dụng Thần'}
        </span>
        <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
          Nét liền: Tương Sinh · Nét đứt: Tương Khắc
        </span>
      </div>

      <svg
        viewBox="-64 -26 548 378"
        width="100%"
        style={{ maxHeight: '320px', display: 'block', margin: '0 auto' }}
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
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--border-strong)" />
          </marker>
        </defs>

        {/* Inner dashed Khắc star */}
        {KHAC_EDGES.map(([i, j]) => {
          const a = PENTAGON_COORDS[i]!;
          const b = PENTAGON_COORDS[j]!;
          const seg = shortenSegment(a.x, a.y, b.x, b.y, 34, 34);
          return (
            <line
              key={`khac-${i}-${j}`}
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.58"
              markerEnd="url(#vm-khac-arrow)"
            />
          );
        })}

        {/* Outer solid Sinh pentagon */}
        {SINH_EDGES.map(([i, j]) => {
          const a = PENTAGON_COORDS[i]!;
          const b = PENTAGON_COORDS[j]!;
          const seg = shortenSegment(a.x, a.y, b.x, b.y, 35, 37);
          return (
            <line
              key={`sinh-${i}-${j}`}
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke="var(--ink-secondary)"
              strokeWidth="1.6"
              opacity="0.72"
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
          const radius = 25 + Math.min(9, Math.round(st.pct * 0.22));

          return (
            <g key={node.el}>
              {isDungThan && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + 7}
                  fill="none"
                  stroke="var(--jade-ink)"
                  strokeWidth="2.4"
                  strokeDasharray="3 2"
                />
              )}
              {isDayMaster && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + 4}
                  fill="none"
                  stroke="var(--astral-gold)"
                  strokeWidth="2"
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={radius}
                fill={st.count === 0 ? 'var(--bg-surface)' : meta.softBg}
                stroke={isKyThan ? 'var(--vermilion-ink)' : meta.color}
                strokeWidth={isDungThan || isDayMaster ? '2.5' : '1.8'}
                strokeDasharray={st.count === 0 ? '4 3' : undefined}
              />
              <text
                x={node.x}
                y={node.y - 6}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="16"
                fontWeight="700"
                fill={meta.color}
                fontFamily="var(--font-display)"
              >
                {meta.hanzi}
              </text>
              <text
                x={node.x}
                y={node.y + 12}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="var(--ink-deep)"
              >
                {st.pct}%
              </text>

              {/* Count pill */}
              <circle
                cx={node.x + radius * 0.72}
                cy={node.y + radius * 0.65}
                r="9.5"
                fill={st.count === 0 ? 'var(--bg-recessed)' : meta.color}
                stroke="var(--bg-surface)"
                strokeWidth="1.5"
              />
              <text
                x={node.x + radius * 0.72}
                y={node.y + radius * 0.65 + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="9.5"
                fontWeight="700"
                fill={st.count === 0 ? 'var(--ink-muted)' : 'var(--bg-surface)'}
              >
                {st.count}
              </text>

              {/* External label & role tag */}
              <text
                x={node.lx}
                y={node.ly}
                textAnchor={node.anchor}
                fontSize="12.5"
                fontWeight="700"
                fill={meta.color}
              >
                {node.el}
                {isDayMaster ? ' · Bạn' : ''}
              </text>
              <text
                x={node.lx}
                y={node.ly + 14}
                textAnchor={node.anchor}
                fontSize="9.5"
                fontWeight={isDungThan || isHyThan || isKyThan ? '700' : '500'}
                fill={
                  isDungThan
                    ? 'var(--jade-ink)'
                    : isKyThan
                      ? 'var(--vermilion-ink)'
                      : isHyThan
                        ? 'var(--astral-gold-ink)'
                        : 'var(--ink-muted)'
                }
              >
                {isDungThan
                  ? '✦ DỤNG THẦN (TRỢ MỆNH)'
                  : isHyThan
                    ? 'HỶ THẦN (HỖ TRỢ)'
                    : isKyThan
                      ? 'KỴ THẦN (TIẾT CHẾ)'
                      : meta.roleHint}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
