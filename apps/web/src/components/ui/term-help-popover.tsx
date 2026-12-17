import * as React from 'react';
import { HelpCircle } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export interface TermHelpPopoverProps {
  term: string;
  children: React.ReactNode;
  defaultTip?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  contentClassName?: string;
  testId?: string;
}

export function TermHelpPopover({
  term,
  children,
  defaultTip,
  side = 'top',
  align = 'center',
  contentClassName,
  testId,
}: TermHelpPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Giải thích: ${term}`}
          data-testid={testId}
          onClick={(e) => e.stopPropagation()}
          className="group/term-help inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-glow)] cursor-pointer"
        >
          <span className="pointer-events-none inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-muted)] group-hover/term-help:border-[var(--border-strong)] group-hover/term-help:text-[var(--ink-deep)]">
            <HelpCircle size={12} aria-hidden="true" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={6}
        collisionPadding={12}
        className={cn(
          'z-70 w-[min(280px,calc(100vw-24px))] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]',
          contentClassName,
        )}
      >
        <div className="flex flex-col gap-1.5">
          <div className="font-semibold text-[var(--ink-deep)]">{term}</div>
          <div>{children}</div>
          {defaultTip && (
            <div className="mt-0.5 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 py-1.5 text-[11px] leading-snug text-[var(--ink-deep)]">
              {defaultTip}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
