import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-xs border px-2 py-0.5 text-xs font-semibold leading-tight whitespace-nowrap',
  {
    variants: {
      variant: {
        default:
          'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
        gold:
          'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]',
        vermilion:
          'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]',
        jade:
          'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]',
        outline:
          'border-[var(--border-strong)] bg-transparent text-[var(--ink-deep)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
