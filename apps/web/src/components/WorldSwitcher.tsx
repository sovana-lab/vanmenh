import { cn } from '../lib/cn';
import { WEST_APP_PATH } from '../lib/router';

export interface WorldSwitcherProps {
  activeWorld: 'east' | 'west';
  onSelectEast: () => void;
  onSelectWest: () => void;
  eastHref?: string;
  compact?: boolean;
  className?: string;
}

export function WorldSwitcher({
  activeWorld,
  onSelectEast,
  onSelectWest,
  eastHref = '/',
  compact = false,
  className,
}: WorldSwitcherProps) {
  return (
    <nav
      aria-label="Chuyển đổi không gian Đông Phương và Tây Phương"
      data-testid="world-switcher"
      className={cn(
        'inline-flex items-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-0.5 shrink-0',
        className,
      )}
    >
      <a
        href={eastHref}
        data-testid="world-switch-east"
        aria-current={activeWorld === 'east' ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault();
          onSelectEast();
        }}
        className={cn(
          'inline-flex items-center justify-center rounded-sm no-underline font-semibold whitespace-nowrap transition-colors',
          compact ? 'min-h-[34px] px-2 text-[11px]' : 'min-h-[38px] px-2.5 text-[12px]',
          activeWorld === 'east'
            ? 'bg-[var(--bg-surface)] text-[var(--ink-deep)] shadow-xs border border-[var(--border-strong)]'
            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent',
        )}
      >
        East · VI
      </a>
      <a
        href={WEST_APP_PATH}
        data-testid="world-switch-west"
        aria-current={activeWorld === 'west' ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault();
          onSelectWest();
        }}
        className={cn(
          'inline-flex items-center justify-center rounded-sm no-underline font-semibold whitespace-nowrap transition-colors',
          compact ? 'min-h-[34px] px-2 text-[11px]' : 'min-h-[38px] px-2.5 text-[12px]',
          activeWorld === 'west'
            ? 'bg-[var(--bg-surface)] text-[var(--ink-deep)] shadow-xs border border-[var(--border-strong)]'
            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent',
        )}
      >
        West · EN
      </a>
    </nav>
  );
}
