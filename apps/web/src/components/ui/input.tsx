import * as React from 'react';
import { cn } from '../../lib/cn';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2 text-[15px] text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] focus-visible:border-[var(--astral-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
