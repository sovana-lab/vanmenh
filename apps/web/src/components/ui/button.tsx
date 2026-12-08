import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'border border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]',
        primary:
          'border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)] hover:bg-[var(--vermilion-hover)] shadow-xs',
        secondary:
          'border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]',
        gold:
          'border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)] hover:border-[var(--astral-gold)]',
        outline:
          'border border-[var(--border-strong)] bg-transparent text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
        ghost:
          'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
      },
      size: {
        default: 'min-h-[44px] px-4 py-2',
        sm: 'min-h-[44px] px-3 py-1.5 text-[13px]',
        lg: 'min-h-[48px] px-6 py-2.5 text-base',
        icon: 'min-h-[44px] min-w-[44px] p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { buttonVariants };
