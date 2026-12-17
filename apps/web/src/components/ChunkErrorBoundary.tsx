import { Component, Fragment, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { resetFailedLazyModules } from '../lib/lazyWithRetry';

export interface ChunkErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onRetry?: () => void;
  className?: string;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
  retryKey: number;
}

export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      retryKey: 0,
    };
  }

  static getDerivedStateFromError(): Partial<ChunkErrorBoundaryState> {
    return { hasError: true };
  }

  private handleRetry = (): void => {
    resetFailedLazyModules();
    this.props.onRetry?.();
    this.setState((prev) => ({
      hasError: false,
      retryKey: prev.retryKey + 1,
    }));
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className={cn(
            'mx-auto my-4 w-full max-w-[680px] rounded-2xl border border-[var(--vermilion-border)] bg-[var(--bg-surface)] p-5 text-[var(--ink-deep)] shadow-sm',
            this.props.className,
          )}
        >
          <div className="space-y-3">
            <p className="m-0 font-display text-base font-bold text-[var(--ink-deep)]">
              {this.props.fallbackTitle ?? 'Không thể tải phần nội dung này'}
            </p>
            <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Kết nối vừa gián đoạn hoặc phiên bản giao diện vừa được cập nhật. Thông tin bạn đã
              nhập vẫn được giữ nguyên.
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 py-2 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer"
            >
              Thử tải lại
            </button>
          </div>
        </div>
      );
    }

    return <Fragment key={this.state.retryKey}>{this.props.children}</Fragment>;
  }
}

export default ChunkErrorBoundary;
