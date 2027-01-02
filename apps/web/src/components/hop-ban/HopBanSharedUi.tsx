import { Briefcase, Heart, HeartHandshake, Users } from 'lucide-react';
import type { ExtendedHopBanMode } from './hopBanTypes';

export function renderModeIcon(mode: ExtendedHopBanMode) {
  switch (mode) {
    case 'HON_NHAN':
      return <Heart size={15} strokeWidth={1.5} aria-hidden="true" />;
    case 'HOP_TAC':
      return <Briefcase size={15} strokeWidth={1.5} aria-hidden="true" />;
    case 'BAN_BE_DONG_NGHIEP':
      return <HeartHandshake size={15} strokeWidth={1.5} aria-hidden="true" />;
    default:
      return <Users size={15} strokeWidth={1.5} aria-hidden="true" />;
  }
}

export function ScoreRing({ score }: { score: number }) {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 75
      ? 'var(--elem-moc)'
      : clamped >= 55
        ? 'var(--astral-gold)'
        : 'var(--vermilion-anchor)';

  return (
    <div
      data-testid="hopban-score-ring"
      className="relative inline-flex h-[84px] w-[84px] shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 84 84" className="h-[84px] w-[84px] -rotate-90" aria-hidden="true">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="var(--border-fine)"
          strokeWidth="6"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="mono"
          style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--vermilion-ink)', lineHeight: 1 }}
        >
          {clamped}
        </span>
        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', marginTop: '0.1rem' }}>
          /100
        </span>
      </div>
    </div>
  );
}
